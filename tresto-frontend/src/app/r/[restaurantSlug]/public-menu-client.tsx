"use client";

import { useEffect, useMemo, useState } from "react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { optionsEqual, useOrderStore } from "@/app/stores/use-order-store";
import type { MealOption } from "@/models/meal-model";

import { getCategoriesAction } from "../../dashboard/meals/categories-actions";
import { getMealsAction } from "../../dashboard/meals/actions";
import { getDataAction } from "./get-data-action";

import {
    Search,
    Plus,
    Minus,
    ShoppingCart,
    X,
    Flame,
    Table,
} from "lucide-react";
import Link from "next/link";
import {
    ApiMealActiveDiscount,
    getDiscountBadgeLabel,
    getEffectiveMealPrice,
    toMealActiveDiscount,
} from "@/helpers/meal-discount";
import { BusinessType } from "@/models/business-type";
import { getUnavailableMessage, type OrderType, type RestaurantAvailability } from "@/models/restaurant-account";

type Restaurant = {
    id: string;
    name: string;
    slug: string;
    status: string;
    business_type: BusinessType;
    availability?: RestaurantAvailability;
    allowed_order_types?: OrderType[];
    /** Delivery is normally offered but switched off in every branch right now. */
    delivery_paused?: boolean;
    created_at: string;
    updated_at: string;
};

type RestaurantSettings = {
    id: string;
    restaurant_id: string;
    primary_color: string;
    secondary_color: string | null;
    logo_url: string | null;
    title: string | null;
    subtitle: string | null;
    hero_image_url: string | null;
    created_at: string;
    updated_at: string;
};

export type RestaurantResponse = {
    restaurant: Restaurant;
    restaurant_settings: RestaurantSettings;
};

type Category = {
    id: string;
    name: string;
};

type Meal = {
    id: string;
    category_id: string;
    name: string;
    description: string | null;
    price: number;
    image_url: string | null;
    is_available: boolean;
    is_popular?: boolean;
    discounted_price?: number;
    active_discount?: ApiMealActiveDiscount | null;
};

type Props = {
    data: RestaurantResponse;
    slug: string;
    table?: {
        id: string;
        branch_id: string;
        number: number;
    }
};

function formatPrice(price: number) {
    return `${price.toLocaleString("ar-IQ")} د.ع`;
}

function getContrastTextColor(hex: string) {
    const normalized = hex.replace("#", "");

    if (!/^[0-9A-Fa-f]{6}$/.test(normalized)) {
        return "#FFFFFF";
    }

    const rgb = [0, 1, 2].map(
        (index) =>
            parseInt(
                normalized.slice(index * 2, index * 2 + 2),
                16
            ) / 255
    );

    const [r, g, b] = rgb.map((value) =>
        value <= 0.03928
            ? value / 12.92
            : Math.pow((value + 0.055) / 1.055, 2.4)
    );

    const luminance =
        0.2126 * r +
        0.7152 * g +
        0.0722 * b;

    const contrastWhite =
        1.05 / (luminance + 0.05);

    const contrastBlack =
        (luminance + 0.05) / 0.05;

    return contrastWhite >= contrastBlack
        ? "#FFFFFF"
        : "#111827";
}

export default function PublicMenuClient({
    data,
    slug,
    table
}: Props) {
    const {
        restaurant,
        restaurant_settings: settings,
    } = data;

    const primaryColor =
        settings.primary_color || "#B42318";

    const secondaryColor =
        settings.secondary_color || "#FFFFFF";

    const primaryTextColor =
        getContrastTextColor(primaryColor);

    const logoUrl = settings.logo_url;

    const restaurantTitle =
        settings.title || restaurant.name;

    // The menu stays browsable while closed; only ordering is disabled (the backend enforces it too).
    const acceptsOrders = restaurant.availability?.accepts_orders ?? true;

    const restaurantSubtitle =
        settings.subtitle;

    const [meals, setMeals] = useState<Meal[]>([]);
    const [categories, setCategories] =
        useState<Category[]>([]);

    const [loadingMeals, setLoadingMeals] =
        useState(true);

    const [loadingCategories, setLoadingCategories] =
        useState(true);

    const [selectedCategory, setSelectedCategory] =
        useState("all");

    const [search, setSearch] = useState("");

    const [cartOpen, setCartOpen] =
        useState(false);

    const cart = useOrderStore(
        (state) => state.cart
    );

    const addItem = useOrderStore(
        (state) => state.addItem
    );

    const removeItem = useOrderStore(
        (state) => state.removeItem
    );

    const updateQuantity = useOrderStore(
        (state) => state.updateQuantity
    );

    const getCartTotal = useOrderStore(
        (state) => state.getCartTotal
    );

    const switchRestaurant = useOrderStore(
        (state) => state.switchRestaurant
    );

    useEffect(() => {
        switchRestaurant(restaurant.id);
    }, [restaurant.id, switchRestaurant]);

    useEffect(() => {
        async function getData() {
            try {
                const {
                    meals,
                    categories,
                } = await getDataAction(slug);

                const mealsData = meals as unknown as Meal[] | { data?: Meal[] };
                const categoriesData = categories as unknown as Category[] | { data?: Category[] };

                setMeals(
                    Array.isArray(mealsData)
                        ? mealsData
                        : mealsData?.data ?? []
                );

                setCategories(
                    Array.isArray(categoriesData)
                        ? categoriesData
                        : categoriesData?.data ?? []
                );
            } catch (error) {
                console.error(
                    "Failed to load menu data:",
                    error
                );

                setMeals([]);
                setCategories([]);
            } finally {
                setLoadingMeals(false);
                setLoadingCategories(false);
            }
        }

        getData();
    }, [slug]);

    const filteredMeals = useMemo(() => {
        const normalizedSearch =
            search.trim().toLowerCase();

        return meals.filter((meal) => {
            const matchesCategory =
                selectedCategory === "all" ||
                meal.category_id === selectedCategory;

            if (!normalizedSearch) {
                return matchesCategory;
            }

            const matchesSearch =
                meal.name
                    .toLowerCase()
                    .includes(normalizedSearch) ||
                meal.description
                    ?.toLowerCase()
                    .includes(normalizedSearch);

            return (
                matchesCategory &&
                matchesSearch
            );
        });
    }, [
        meals,
        selectedCategory,
        search,
    ]);

    const cartCount = cart.reduce(
        (total, item) =>
            total + item.quantity,
        0
    );

    const cartTotal = getCartTotal();

    function getMealPricing(meal: Meal) {
        const originalPrice = Number(meal.price);
        const finalPrice = getEffectiveMealPrice({
            price: originalPrice,
            discountedPrice: meal.discounted_price,
        });
        const discount = toMealActiveDiscount(meal.active_discount);

        return {
            originalPrice,
            finalPrice,
            discount: finalPrice < originalPrice ? discount : null,
        };
    }

    function addToCart(meal: Meal) {
        const { originalPrice, finalPrice } = getMealPricing(meal);

        addItem({
            mealId: meal.id,
            quantity: 1,
            name: meal.name,
            price: finalPrice,
            originalPrice: finalPrice < originalPrice ? originalPrice : undefined,
        });
    }

    /**
     * Decreases one specific cart line (meal + its selected options) by one.
     */
    function decreaseFromCart(
        mealId: string,
        selectedOptions: MealOption[] = []
    ) {
        const item = cart.find(
            (item) =>
                item.mealId === mealId &&
                optionsEqual(
                    item.selectedOptions,
                    selectedOptions
                )
        );

        if (!item) {
            return;
        }

        if (item.quantity <= 1) {
            removeItem(mealId, selectedOptions);
            return;
        }

        updateQuantity(
            mealId,
            item.quantity - 1,
            selectedOptions
        );
    }

    function getMealQuantity(
        mealId: string
    ) {
        return (
            cart.find(
                (item) =>
                    item.mealId === mealId &&
                    optionsEqual(item.selectedOptions, [])
            )?.quantity ?? 0
        );
    }

    return (
        <main
            dir="rtl"
            className="min-h-screen bg-[#FAFAFA] pb-28"
            style={
                {
                    "--primary": primaryColor,
                    "--secondary": secondaryColor,
                } as React.CSSProperties
            }
        >
            <header
                className="sticky top-0 z-30 border-b border-gray-200/70 bg-white/95 backdrop-blur"
                dir="ltr"
            >
                <div className="mx-auto flex h-16 max-w-3xl items-center px-4">
                    <div className="flex items-center gap-3">
                        <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl bg-gray-100">
                            {logoUrl ? (
                                <img
                                    src={logoUrl}
                                    alt={restaurant.name}
                                    className="h-full w-full object-contain"
                                />
                            ) : (
                                <span
                                    className="text-lg font-bold"
                                    style={{
                                        color: primaryColor,
                                    }}
                                >
                                    {restaurant.name
                                        .charAt(0)
                                        .toUpperCase()}
                                </span>
                            )}
                        </div>

                        <h1
                            className="text-xl font-bold"
                            style={{
                                color: primaryColor,
                            }}
                        >
                            {restaurant.name}
                        </h1>
                    </div>
                </div>
            </header>

            {!acceptsOrders && (
                <div
                    role="status"
                    className="border-b border-amber-200 bg-amber-50 px-4 py-3 text-center text-sm font-semibold text-amber-800"
                >
                    {getUnavailableMessage(restaurant.availability?.reason)}
                </div>
            )}

            <div className="mx-auto max-w-3xl px-4">
                <section
                    className="overflow-hidden rounded-b-[2rem] px-6 py-10 text-center shadow-sm"
                    style={{
                        backgroundColor:
                            primaryColor,
                    }}
                >
                    <div className="mx-auto flex max-w-xl flex-col items-center">
                        {logoUrl && (
                            <div className="mb-5 flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl bg-white shadow-md">
                                <img
                                    src={logoUrl}
                                    alt={restaurant.name}
                                    className="h-full w-full object-contain p-2"
                                />
                            </div>
                        )}

                        <h2
                            className="text-3xl font-extrabold tracking-tight"
                            style={{
                                color:
                                    primaryTextColor,
                            }}
                        >
                            {restaurantTitle}
                        </h2>

                        {restaurantSubtitle && (
                            <p
                                className="mt-2 text-sm font-medium"
                                style={{
                                    color:
                                        primaryTextColor,
                                    opacity: 0.85,
                                }}
                            >
                                {restaurantSubtitle}
                            </p>
                        )}
                    </div>
                </section>

                <section className="mt-7">
                    <div className="relative">
                        <Search className="absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />

                        <input
                            type="search"
                            value={search}
                            onChange={(event) =>
                                setSearch(
                                    event.target.value
                                )
                            }
                            placeholder="ابحث عن وجبتك المفضلة..."
                            className="h-12 w-full rounded-full border border-gray-200 bg-white pr-12 pl-4 text-sm font-medium text-gray-800 shadow-sm outline-none transition placeholder:text-gray-400"
                            style={{
                                borderColor: search
                                    ? primaryColor
                                    : undefined,
                            }}
                        />
                    </div>
                </section>

                <section className="mt-4">
                    <div className="flex gap-3 overflow-x-auto pb-2">
                        <button
                            type="button"
                            onClick={() =>
                                setSelectedCategory(
                                    "all"
                                )
                            }
                            className="shrink-0 rounded-full border px-5 py-2.5 text-sm font-semibold transition"
                            style={
                                selectedCategory ===
                                    "all"
                                    ? {
                                        backgroundColor:
                                            primaryColor,
                                        borderColor:
                                            primaryColor,
                                        color:
                                            primaryTextColor,
                                    }
                                    : {
                                        backgroundColor:
                                            "#FFFFFF",
                                        borderColor:
                                            `${primaryColor}35`,
                                        color:
                                            "#4B5563",
                                    }
                            }
                        >
                            الكل
                        </button>

                        {!loadingCategories &&
                            categories.map(
                                (category) => {
                                    const active =
                                        selectedCategory ===
                                        category.id;

                                    return (
                                        <button
                                            key={
                                                category.id
                                            }
                                            type="button"
                                            onClick={() =>
                                                setSelectedCategory(
                                                    category.id
                                                )
                                            }
                                            className="shrink-0 rounded-3xl border px-5 py-2.5 text-lg font-semibold transition"
                                            style={
                                                active
                                                    ? {
                                                        backgroundColor:
                                                            primaryColor,
                                                        borderColor:
                                                            primaryColor,
                                                        color:
                                                            primaryTextColor,
                                                    }
                                                    : {
                                                        backgroundColor:
                                                            "#FFFFFF",
                                                        borderColor:
                                                            `${primaryColor}35`,
                                                        color:
                                                            "#4B5563",
                                                    }
                                            }
                                        >
                                            {
                                                category.name
                                            }
                                        </button>
                                    );
                                }
                            )}
                    </div>
                </section>

                <section className="mt-7">
                    <div className="mb-4 flex items-end justify-between">
                        <div>
                            <h2 className="text-xl font-extrabold text-gray-950">
                                القائمة
                            </h2>

                            <p className="mt-1 text-xs font-medium text-gray-500">
                                اختر ما يناسبك
                            </p>
                        </div>

                        {!loadingMeals && (
                            <span className="text-xs font-semibold text-gray-400">
                                {
                                    filteredMeals.length
                                }{" "}
                                وجبة
                            </span>
                        )}
                    </div>

                    {loadingMeals ? (
                        <div className="space-y-5">
                            {[1, 2, 3].map(
                                (item) => (
                                    <div
                                        key={item}
                                        className="h-52 animate-pulse rounded-2xl border border-gray-200 bg-white"
                                    />
                                )
                            )}
                        </div>
                    ) : filteredMeals.length ===
                        0 ? (
                        <div className="rounded-2xl border border-gray-200 bg-white px-6 py-16 text-center">
                            <div
                                className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl"
                                style={{
                                    backgroundColor:
                                        `${primaryColor}12`,
                                }}
                            >
                                <Search
                                    className="h-6 w-6"
                                    style={{
                                        color:
                                            primaryColor,
                                    }}
                                />
                            </div>

                            <h3 className="mt-4 text-base font-bold text-gray-900">
                                لم نجد ما تبحث عنه
                            </h3>

                            <p className="mt-1 text-sm text-gray-500">
                                جرب البحث باسم وجبة أخرى.
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-3">
                            {filteredMeals.map(
                                (meal) => {
                                    const quantity =
                                        getMealQuantity(
                                            meal.id
                                        );
                                    const {
                                        originalPrice,
                                        finalPrice,
                                        discount,
                                    } = getMealPricing(meal);

                                    return (
                                        <article
                                            key={meal.id}
                                            className="relative flex gap-3 overflow-hidden rounded-2xl border border-gray-200 bg-white p-3 shadow-sm"
                                        >
                                            <Link
                                                href={table ? `/t/${table.id}/meal/${meal.id}` : `/r/${slug}/meal/${meal.id}`}
                                                className="absolute inset-0 z-0"
                                                aria-label={`عرض تفاصيل ${meal.name}`}
                                            />

                                            <div className="pointer-events-none relative z-10 h-28 w-28 shrink-0 overflow-hidden rounded-xl bg-gray-100 sm:h-32 sm:w-32">
                                                {meal.image_url ? (
                                                    <img
                                                        src={meal.image_url}
                                                        alt={meal.name}
                                                        className="h-full w-full object-cover"
                                                    />
                                                ) : (
                                                    <div
                                                        className="flex h-full w-full items-center justify-center text-3xl font-extrabold"
                                                        style={{
                                                            color: `${primaryColor}55`,
                                                        }}
                                                    >
                                                        {meal.name.charAt(0)}
                                                    </div>
                                                )}

                                                {discount && meal.is_available && (
                                                    <span
                                                        className="absolute right-1.5 top-1.5 rounded-full px-2 py-0.5 text-[11px] font-extrabold shadow-sm"
                                                        style={{
                                                            backgroundColor: primaryColor,
                                                            color: primaryTextColor,
                                                        }}
                                                    >
                                                        {getDiscountBadgeLabel(discount)}
                                                    </span>
                                                )}

                                                {!meal.is_available && (
                                                    <div className="absolute inset-0 flex items-center justify-center bg-black/45">
                                                        <span className="rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-gray-800">
                                                            غير متوفر
                                                        </span>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="pointer-events-none relative z-10 flex min-w-0 flex-1 flex-col justify-between">
                                                <div className="min-w-0">
                                                    <div className="flex items-start gap-2">
                                                        <h3 className="min-w-0 flex-1 text-base font-extrabold leading-6 text-gray-950">
                                                            {meal.name}
                                                        </h3>

                                                        {meal.is_popular && (
                                                            <span
                                                                className="flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold"
                                                                style={{
                                                                    color: primaryColor,
                                                                    backgroundColor: `${primaryColor}12`,
                                                                }}
                                                            >
                                                                <Flame className="h-3 w-3" />
                                                                الأكثر طلباً
                                                            </span>
                                                        )}
                                                    </div>

                                                    {meal.description && (
                                                        <p className="mt-1 line-clamp-2 text-sm font-medium leading-5 text-gray-500">
                                                            {meal.description}
                                                        </p>
                                                    )}
                                                </div>

                                                <div className="mt-2 flex items-end justify-between gap-2">
                                                    <div className="min-w-0">
                                                        <span
                                                            className="block text-base font-extrabold"
                                                            style={{
                                                                color: primaryColor,
                                                            }}
                                                        >
                                                            {formatPrice(finalPrice)}
                                                        </span>

                                                        {discount && (
                                                            <span className="block text-xs font-semibold text-gray-400 line-through">
                                                                {formatPrice(originalPrice)}
                                                            </span>
                                                        )}
                                                    </div>

                                                    {meal.is_available &&
                                                        (quantity === 0 ? (
                                                            <button
                                                                type="button"
                                                                onClick={() => addToCart(meal)}
                                                                aria-label={`إضافة ${meal.name} إلى الطلب`}
                                                                className="pointer-events-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-full shadow-sm transition active:scale-95"
                                                                style={{
                                                                    backgroundColor: primaryColor,
                                                                    color: primaryTextColor,
                                                                }}
                                                            >
                                                                <Plus className="h-5 w-5" />
                                                            </button>
                                                        ) : (
                                                            <div
                                                                className="pointer-events-auto flex shrink-0 items-center gap-2 rounded-full border bg-white px-1.5 py-1"
                                                                style={{
                                                                    borderColor: `${primaryColor}35`,
                                                                }}
                                                            >
                                                                <button
                                                                    type="button"
                                                                    onClick={() => addToCart(meal)}
                                                                    aria-label={`زيادة كمية ${meal.name}`}
                                                                    className="flex h-7 w-7 items-center justify-center rounded-full"
                                                                    style={{
                                                                        backgroundColor: primaryColor,
                                                                        color: primaryTextColor,
                                                                    }}
                                                                >
                                                                    <Plus className="h-4 w-4" />
                                                                </button>

                                                                <span className="min-w-4 text-center text-sm font-bold">
                                                                    {quantity}
                                                                </span>

                                                                <button
                                                                    type="button"
                                                                    onClick={() =>
                                                                        decreaseFromCart(meal.id)
                                                                    }
                                                                    aria-label={`تقليل كمية ${meal.name}`}
                                                                    className="flex h-7 w-7 items-center justify-center rounded-full border text-gray-600"
                                                                    style={{
                                                                        borderColor: `${primaryColor}35`,
                                                                    }}
                                                                >
                                                                    <Minus className="h-4 w-4" />
                                                                </button>
                                                            </div>
                                                        ))}
                                                </div>
                                            </div>
                                        </article>
                                    );
                                }
                            )}
                        </div>
                    )}
                </section>
            </div>

            {/* Base UI dialog: moves focus into the sheet, keeps Tab inside it, closes on Escape and
                returns focus to the "View order" button. */}
            <DialogPrimitive.Root open={cartOpen} onOpenChange={setCartOpen}>
            {cartCount > 0 && (
                <div className="fixed bottom-0 left-0 right-0 z-40 px-4 pb-4">
                    <div className="mx-auto max-w-3xl">
                        <DialogPrimitive.Trigger
                            className="flex h-14 w-full items-center justify-between rounded-full px-5 text-white shadow-xl"
                            style={{
                                backgroundColor:
                                    primaryColor,
                            }}
                        >
                            <div className="flex items-center gap-2">
                                <ShoppingCart className="h-5 w-5" />

                                <span className="text-sm font-bold">
                                    عرض الطلب
                                </span>
                            </div>

                            <div className="flex items-center gap-3">
                                <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold">
                                    {cartCount} عناصر
                                </span>

                                <span className="text-sm font-extrabold">
                                    {formatPrice(
                                        cartTotal
                                    )}
                                </span>
                            </div>
                        </DialogPrimitive.Trigger>
                    </div>
                </div>
            )}

            <DialogPrimitive.Portal>
                <DialogPrimitive.Backdrop className="fixed inset-0 z-50 bg-black/40" />

                <DialogPrimitive.Popup
                    dir="rtl"
                    className="fixed bottom-0 left-0 right-0 z-50 max-h-[85vh] overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl outline-none"
                >
                        <div className="mx-auto w-full max-w-3xl">
                            <div className="flex items-center justify-between">
                                <div>
                                    <DialogPrimitive.Title className="text-xl font-extrabold text-gray-950">
                                        طلبك
                                    </DialogPrimitive.Title>

                                    <DialogPrimitive.Description className="mt-1 text-xs font-medium text-gray-500">
                                        راجع طلبك قبل المتابعة
                                    </DialogPrimitive.Description>
                                </div>

                                <DialogPrimitive.Close
                                    aria-label="إغلاق سلة الطلب"
                                    className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-gray-600"
                                >
                                    <X className="h-5 w-5" aria-hidden="true" />
                                </DialogPrimitive.Close>
                            </div>

                            <div className="mt-6 space-y-3">
                                {cart.map(
                                    (item) => (
                                        <div
                                            key={`${item.mealId}-${JSON.stringify(
                                                item.selectedOptions ?? []
                                            )}`}
                                            className="flex items-center gap-3 rounded-2xl bg-[#FAFAFA] p-3"
                                        >
                                            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-gray-100 text-xs font-bold text-gray-400">
                                                وجبة
                                            </div>

                                            <div className="min-w-0 flex-1">
                                                <h3 className="truncate text-sm font-bold text-gray-950">
                                                    {
                                                        item.name
                                                    }
                                                </h3>

                                                <p
                                                    className="mt-1 text-sm font-bold"
                                                    style={{
                                                        color:
                                                            primaryColor,
                                                    }}
                                                >
                                                    {formatPrice(
                                                        item.price ??
                                                        0
                                                    )}

                                                    {item.originalPrice !== undefined &&
                                                        item.originalPrice > (item.price ?? 0) && (
                                                            <span className="mr-2 text-xs font-semibold text-gray-400 line-through">
                                                                {formatPrice(item.originalPrice)}
                                                            </span>
                                                        )}
                                                </p>
                                            </div>

                                            <div className="flex items-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        addItem(
                                                            {
                                                                mealId:
                                                                    item.mealId,
                                                                quantity: 1,
                                                                selectedOptions:
                                                                    item.selectedOptions,
                                                                name:
                                                                    item.name,
                                                                price:
                                                                    item.price,
                                                                originalPrice:
                                                                    item.originalPrice,
                                                            }
                                                        )
                                                    }
                                                    aria-label={`زيادة كمية ${item.name ?? "الوجبة"}`}
                                                    className="flex h-8 w-8 items-center justify-center rounded-full text-white"
                                                    style={{
                                                        backgroundColor:
                                                            primaryColor,
                                                    }}
                                                >
                                                    <Plus className="h-4 w-4" aria-hidden="true" />
                                                </button>

                                                <span
                                                    className="w-5 text-center text-sm font-bold"
                                                    aria-live="polite"
                                                    aria-label={`الكمية ${item.quantity}`}
                                                >
                                                    {
                                                        item.quantity
                                                    }
                                                </span>

                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        decreaseFromCart(
                                                            item.mealId,
                                                            item.selectedOptions ??
                                                            []
                                                        )
                                                    }
                                                    aria-label={
                                                        item.quantity === 1
                                                            ? `حذف ${item.name ?? "الوجبة"} من الطلب`
                                                            : `تقليل كمية ${item.name ?? "الوجبة"}`
                                                    }
                                                    className="flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 text-gray-600"
                                                >
                                                    <Minus className="h-4 w-4" aria-hidden="true" />
                                                </button>
                                            </div>
                                        </div>
                                    )
                                )}
                            </div>

                            <div className="mt-6 border-t border-gray-200 pt-5">
                                <div className="flex items-center justify-between">
                                    <span className="text-sm font-semibold text-gray-500">
                                        المجموع
                                    </span>

                                    <span
                                        className="text-xl font-extrabold"
                                        style={{
                                            color:
                                                primaryColor,
                                        }}
                                    >
                                        {formatPrice(
                                            cartTotal
                                        )}
                                    </span>
                                </div>

                                {!acceptsOrders && (
                                    <p className="mt-4 rounded-xl bg-amber-50 p-3 text-center text-sm font-semibold text-amber-800">
                                        {getUnavailableMessage(restaurant.availability?.reason)}
                                    </p>
                                )}

                                <Link
                                    aria-disabled={!acceptsOrders}
                                    href={
                                        !acceptsOrders
                                            ? "#"
                                            : table
                                            ? `/t/${table.id}/checkout`
                                            : `/r/${slug}/checkout?slug=${slug}`
                                    }
                                    onClick={() =>
                                        setCartOpen(
                                            false
                                        )
                                    }
                                    className={`mt-5 flex w-full items-center justify-center rounded-2xl py-3.5 text-lg font-bold shadow-md ${
                                        acceptsOrders ? "" : "pointer-events-none opacity-50"
                                    }`}
                                    style={{
                                        backgroundColor:
                                            primaryColor,
                                        color:
                                            primaryTextColor,
                                    }}
                                >
                                    متابعة الطلب
                                </Link>
                            </div>
                        </div>
                </DialogPrimitive.Popup>
            </DialogPrimitive.Portal>
            </DialogPrimitive.Root>
        </main>
    );
}