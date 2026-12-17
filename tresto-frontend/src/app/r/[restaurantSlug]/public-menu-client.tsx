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
import BrandMark from "@/components/brand/brand-mark";
import DishArt from "@/components/brand/dish-art";
import {
    ApiMealActiveDiscount,
    getDiscountBadgeLabel,
    getEffectiveMealPrice,
    isOrderTypeLimitedDiscount,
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
    return `${price.toLocaleString("en-US")} د.ع`;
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

    // Ordering controls (add buttons, cart bar) only exist while the restaurant takes orders.
    const showCart = acceptsOrders && cartCount > 0;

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
            isPriceLowered: finalPrice < originalPrice,
            // A discount limited to some order types keeps its badge without a lowered price.
            discount: finalPrice < originalPrice || isOrderTypeLimitedDiscount(discount) ? discount : null,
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

    const mealImages = new Map(meals.map((meal) => [meal.id, meal.image_url]));
    const heroImageUrl = settings.hero_image_url;
    const isSearching = search.trim().length > 0;

    return (
        <main
            dir="rtl"
            className="min-h-screen bg-ui-menu-bg text-ui-ink"
            style={
                {
                    "--primary": primaryColor,
                    "--secondary": secondaryColor,
                    paddingBottom: showCart ? "calc(85px + env(safe-area-inset-bottom) + 16px)" : "32px",
                } as React.CSSProperties
            }
        >
            {/* Header: restaurant and branch on the right, platform identity kept separate on the left. */}
            <header className="sticky top-0 z-30 border-b border-ui-line bg-ui-menu-bg">
                <div className="mx-auto flex h-17 max-w-150 items-center gap-3 px-5">
                    <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-[10px] border border-ui-line bg-white">
                        {logoUrl ? (
                            <img src={logoUrl} alt="" className="size-full object-contain" />
                        ) : (
                            <span className="text-lg font-semibold" style={{ color: primaryColor }}>
                                {restaurant.name.charAt(0).toUpperCase()}
                            </span>
                        )}
                    </div>
                    <div className="min-w-0 flex-1">
                        <h1 className="truncate text-[17px] font-semibold leading-tight">{restaurant.name}</h1>
                        <p className="truncate text-xs text-ui-muted">
                            {table ? `طاولة ${table.number.toLocaleString("en-US")}` : "قائمة الطعام"}
                        </p>
                    </div>
                    <BrandMark size="sm" symbolOnly className="opacity-90" />
                </div>
            </header>

            {!acceptsOrders && (
                <div
                    role="status"
                    className="border-b border-amber-200 bg-amber-50 px-5 py-3 text-center text-sm font-semibold text-amber-800"
                >
                    {getUnavailableMessage(restaurant.availability?.reason)}
                </div>
            )}

            <div className="mx-auto max-w-150 px-5">
                {/* Food cover with the restaurant banner overlapping its lower edge. */}
                <section className={`relative mt-5 ${restaurantSubtitle ? "pb-13" : acceptsOrders ? "pb-7" : ""}`}>
                    <div className="aspect-390/242 w-full overflow-hidden rounded-[22px] bg-ui-hero-sand">
                        {heroImageUrl ? (
                            <img src={heroImageUrl} alt="" className="size-full object-cover object-center" />
                        ) : logoUrl ? (
                            <div className="flex size-full items-center justify-center" style={{ backgroundColor: `${primaryColor}14` }}>
                                <img src={logoUrl} alt="" className="h-1/2 w-1/2 object-contain" />
                            </div>
                        ) : (
                            <DishArt />
                        )}
                    </div>
                    {/* The name is shown once, in the header; this banner carries the status and subtitle. */}
                    {(acceptsOrders || restaurantSubtitle) && (
                        <div
                            className={`absolute inset-x-4.5 bottom-0 flex flex-col items-start justify-center gap-2 rounded-2xl px-5 py-3 ${restaurantSubtitle ? "min-h-21.75" : ""}`}
                            style={{ backgroundColor: primaryColor, color: primaryTextColor }}
                        >
                            {acceptsOrders && (
                                <span className="inline-flex h-7 items-center gap-1.5 rounded-[14px] bg-white px-3 text-xs font-semibold text-emerald-700">
                                    <span className="size-2 rounded-full bg-emerald-500" aria-hidden="true" />
                                    مفتوح الآن
                                </span>
                            )}
                            {restaurantSubtitle && (
                                <p className="line-clamp-2 text-[15px] font-semibold leading-snug">{restaurantSubtitle}</p>
                            )}
                        </div>
                    )}
                </section>

                <section className="mt-5">
                    <div className="relative">
                        <label htmlFor="menu-search" className="sr-only">ابحث عن وجبة</label>
                        <Search className="pointer-events-none absolute right-4 top-1/2 size-5 -translate-y-1/2 text-ui-muted" strokeWidth={1.7} />
                        <input
                            id="menu-search"
                            type="search"
                            value={search}
                            onChange={(event) => setSearch(event.target.value)}
                            placeholder="ابحث عن وجبتك المفضلة..."
                            className="h-12.75 w-full rounded-[14px] border border-ui-line bg-white pl-4 pr-12 text-[15px] text-ui-ink outline-none transition placeholder:text-ui-muted focus:border-primary"
                        />
                    </div>
                </section>

                <nav aria-label="الفئات" className="-mx-5 mt-4 flex gap-2 overflow-x-auto px-5 pb-1">
                    {[{ id: "all", name: "الكل" }, ...(loadingCategories ? [] : categories)].map((category) => {
                        const active = selectedCategory === category.id;
                        return (
                            <button
                                key={category.id}
                                type="button"
                                aria-pressed={active}
                                onClick={() => setSelectedCategory(category.id)}
                                className="h-9.5 shrink-0 rounded-[10px] border px-4 text-sm transition"
                                style={
                                    active
                                        ? { backgroundColor: primaryColor, borderColor: primaryColor, color: primaryTextColor, fontWeight: 600 }
                                        : { backgroundColor: "#FFFFFF", borderColor: "var(--ui-line)", color: "var(--ui-ink)" }
                                }
                            >
                                {category.name}
                            </button>
                        );
                    })}
                </nav>

                <section className="mt-7" aria-live="polite">
                    <div className="mb-4 flex items-end justify-between gap-3">
                        <div className="min-w-0">
                            <h2 className="text-[25px] font-semibold leading-tight">
                                {isSearching ? "نتائج البحث" : "القائمة"}
                            </h2>
                            <p className="mt-1 truncate text-sm">
                                {isSearching ? (
                                    <>عن «<bdi>{search.trim()}</bdi>»</>
                                ) : table ? (
                                    `طاولة ${table.number.toLocaleString("en-US")} · اختر ما يناسبك`
                                ) : (
                                    "اختر ما يناسبك"
                                )}
                            </p>
                            <p>
                                {selectedCategory == "all" ? "الكل" : categories.find((category) => category.id === selectedCategory)?.name}
                            </p>
                        </div>
                        {!loadingMeals && (
                            <span className="shrink-0 text-xs text-ui-muted">
                                {filteredMeals.length.toLocaleString("en-US")} وجبة
                            </span>
                        )}
                    </div>


                    {loadingMeals ? (
                        <div className="space-y-5">
                            {[1, 2, 3].map((item) => (
                                <div key={item} className="flex animate-pulse items-center gap-3 rounded-2xl border border-ui-line bg-white p-3">
                                    <div className="size-24 shrink-0 rounded-xl bg-ui-admin-bg" />
                                    <div className="flex-1 space-y-2">
                                        <div className="h-4 w-1/2 rounded bg-ui-admin-bg" />
                                        <div className="h-3 w-3/4 rounded bg-ui-admin-bg" />
                                        <div className="h-4 w-1/4 rounded bg-ui-admin-bg" />
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : selectedCategory === "all" ? (
                        <div className="grid grid-cols-1 gap-5">
                            {categories.map((category) => {
                                return (
                                    <div>
                                        <p className="mb-2">{category.name}</p>
                                        {meals.map((meal) => {
                                            if (!meals.length) {
                                                return ; 
                                            }
                                            if (category.id == meal.category_id) {

                                                const quantity = getMealQuantity(meal.id);
                                                const { originalPrice, finalPrice, isPriceLowered, discount } = getMealPricing(meal);
                                                return (
                                                    <article
                                                        key={meal.id}
                                                        className="relative flex items-center gap-3 rounded-2xl border border-ui-line bg-white p-3 mb-3"
                                                    >
                                                        <Link
                                                            href={table ? `/t/${table.id}/meal/${meal.id}` : `/r/${slug}/meal/${meal.id}`}
                                                            className="absolute inset-0 z-0 rounded-2xl"
                                                            aria-label={`عرض تفاصيل ${meal.name}`}
                                                        />

                                                        {/* RTL: first child sits on the right */}
                                                        <div className="pointer-events-none relative z-10 size-24 shrink-0 overflow-hidden rounded-xl bg-ui-admin-bg sm:size-28">
                                                            {meal.image_url ? (
                                                                <img src={meal.image_url} alt={meal.name} className="size-full object-cover object-center" />
                                                            ) : (
                                                                <div
                                                                    className="flex size-full items-center justify-center text-3xl font-semibold"
                                                                    style={{ color: `${primaryColor}55` }}
                                                                >
                                                                    {meal.name.charAt(0)}
                                                                </div>
                                                            )}

                                                            {discount && meal.is_available && (
                                                                <span
                                                                    className="absolute right-1.5 top-1.5 inline-flex h-5 items-center rounded-[10px] px-2 text-[10px] font-semibold"
                                                                    style={{ backgroundColor: primaryColor, color: primaryTextColor }}
                                                                >
                                                                    {getDiscountBadgeLabel(discount)}
                                                                </span>
                                                            )}

                                                            {!meal.is_available && (
                                                                <div className="absolute inset-0 flex items-center justify-center bg-ui-scrim">
                                                                    <span className="inline-flex h-6 items-center rounded-[12px] bg-white px-2 text-[11px] font-semibold text-ui-ink">
                                                                        غير متوفر
                                                                    </span>
                                                                </div>
                                                            )}
                                                        </div>

                                                        <div className="pointer-events-none relative z-10 flex min-w-0 flex-1 flex-col">
                                                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                                                <h3 className="line-clamp-2 min-w-0 wrap-break-word text-base font-semibold leading-snug">{meal.name}</h3>
                                                                {meal.is_popular && (
                                                                    <span
                                                                        className="inline-flex h-6 shrink-0 items-center gap-1 rounded-[12px] px-2 text-[11px] font-semibold"
                                                                        style={{ color: primaryColor, backgroundColor: `${primaryColor}14` }}
                                                                    >
                                                                        <Flame className="size-3" strokeWidth={1.7} />
                                                                        الأكثر طلباً
                                                                    </span>
                                                                )}
                                                            </div>

                                                            {meal.description && (
                                                                <p className="mt-1 line-clamp-2 wrap-break-word text-[13px] leading-5 font-medium">{meal.description}</p>
                                                            )}

                                                            <div className="mt-2">
                                                                <span className="block text-base font-semibold">{formatPrice(finalPrice)}</span>
                                                                {isPriceLowered && (
                                                                    <span className="block text-xs text-ui-muted line-through">
                                                                        {formatPrice(originalPrice)}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>

                                                        {acceptsOrders && meal.is_available &&
                                                            (quantity === 0 ? (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => addToCart(meal)}
                                                                    aria-label={`إضافة ${meal.name} إلى الطلب`}
                                                                    className="relative z-10 flex size-9 shrink-0 items-center justify-center self-center rounded-[10px] transition before:absolute before:-inset-1.5 before:content-[''] active:scale-95"
                                                                    style={{ backgroundColor: primaryColor, color: primaryTextColor }}
                                                                >
                                                                    <Plus className="size-5" strokeWidth={1.7} />
                                                                </button>
                                                            ) : (
                                                                <div className="relative z-10 flex shrink-0 flex-row items-center gap-1.5 self-center">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => addToCart(meal)}
                                                                        aria-label={`زيادة كمية ${meal.name}`}
                                                                        className="flex size-9 items-center justify-center rounded-[10px]"
                                                                        style={{ backgroundColor: primaryColor, color: primaryTextColor }}
                                                                    >
                                                                        <Plus className="size-4" strokeWidth={1.7} />
                                                                    </button>
                                                                    <span className="min-w-5 text-center text-[15px] font-semibold" aria-live="polite">
                                                                        {quantity.toLocaleString("en-US")}
                                                                    </span>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => decreaseFromCart(meal.id)}
                                                                        aria-label={`تقليل كمية ${meal.name}`}
                                                                        className="flex size-9 items-center justify-center rounded-[10px] border border-ui-line bg-white text-ui-ink"
                                                                    >
                                                                        <Minus className="size-4" strokeWidth={1.7} />
                                                                    </button>
                                                                </div>
                                                            ))}
                                                    </article>
                                                )
                                            }
                                            return null;
                                        })}
                                    </div>
                                );
                            })
                            }
                        </div>
                    ) : filteredMeals.length === 0 ? (
                        <div className="flex min-h-59.5 flex-col items-center justify-center rounded-[18px] bg-ui-cream px-6 py-10 text-center">
                            <h3 className="text-[25px] font-semibold">لم نجد ما تبحث عنه</h3>
                            <p className="mt-2 text-base text-ui-muted">جرب البحث باسم وجبة أخرى أو اختر فئة مختلفة.</p>
                            <button
                                type="button"
                                onClick={() => {
                                    setSearch("");
                                    setSelectedCategory("all");
                                }}
                                className="mt-6 inline-flex h-11.5 items-center justify-center rounded-[10px] border border-ui-line bg-white px-6 text-[15px] font-semibold text-ui-ink"
                            >
                                العودة إلى القائمة
                            </button>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-5">
                            {filteredMeals.map((meal) => {
                                const quantity = getMealQuantity(meal.id);
                                const { originalPrice, finalPrice, isPriceLowered, discount } = getMealPricing(meal);

                                return (
                                    <article
                                        key={meal.id}
                                        className="relative flex items-center gap-3 rounded-2xl border border-ui-line bg-white p-3"
                                    >
                                        <Link
                                            href={table ? `/t/${table.id}/meal/${meal.id}` : `/r/${slug}/meal/${meal.id}`}
                                            className="absolute inset-0 z-0 rounded-2xl"
                                            aria-label={`عرض تفاصيل ${meal.name}`}
                                        />

                                        {/* RTL: first child sits on the right */}
                                        <div className="pointer-events-none relative z-10 size-24 shrink-0 overflow-hidden rounded-xl bg-ui-admin-bg sm:size-28">
                                            {meal.image_url ? (
                                                <img src={meal.image_url} alt={meal.name} className="size-full object-cover object-center" />
                                            ) : (
                                                <div
                                                    className="flex size-full items-center justify-center text-3xl font-semibold"
                                                    style={{ color: `${primaryColor}55` }}
                                                >
                                                    {meal.name.charAt(0)}
                                                </div>
                                            )}

                                            {discount && meal.is_available && (
                                                <span
                                                    className="absolute right-1.5 top-1.5 inline-flex h-5 items-center rounded-[10px] px-2 text-[10px] font-semibold"
                                                    style={{ backgroundColor: primaryColor, color: primaryTextColor }}
                                                >
                                                    {getDiscountBadgeLabel(discount)}
                                                </span>
                                            )}

                                            {!meal.is_available && (
                                                <div className="absolute inset-0 flex items-center justify-center bg-ui-scrim">
                                                    <span className="inline-flex h-6 items-center rounded-[12px] bg-white px-2 text-[11px] font-semibold text-ui-ink">
                                                        غير متوفر
                                                    </span>
                                                </div>
                                            )}
                                        </div>

                                        <div className="pointer-events-none relative z-10 flex min-w-0 flex-1 flex-col">
                                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                                                <h3 className="line-clamp-2 min-w-0 wrap-break-word text-base font-semibold leading-snug">{meal.name}</h3>
                                                {meal.is_popular && (
                                                    <span
                                                        className="inline-flex h-6 shrink-0 items-center gap-1 rounded-[12px] px-2 text-[11px] font-semibold"
                                                        style={{ color: primaryColor, backgroundColor: `${primaryColor}14` }}
                                                    >
                                                        <Flame className="size-3" strokeWidth={1.7} />
                                                        الأكثر طلباً
                                                    </span>
                                                )}
                                            </div>

                                            {meal.description && (
                                                <p className="mt-1 line-clamp-2 wrap-break-word text-[13px] leading-5 font-medium">{meal.description}</p>
                                            )}

                                            <div className="mt-2">
                                                <span className="block text-base font-semibold">{formatPrice(finalPrice)}</span>
                                                {isPriceLowered && (
                                                    <span className="block text-xs text-ui-muted line-through">
                                                        {formatPrice(originalPrice)}
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        {acceptsOrders && meal.is_available &&
                                            (quantity === 0 ? (
                                                <button
                                                    type="button"
                                                    onClick={() => addToCart(meal)}
                                                    aria-label={`إضافة ${meal.name} إلى الطلب`}
                                                    className="relative z-10 flex size-9 shrink-0 items-center justify-center self-center rounded-[10px] transition before:absolute before:-inset-1.5 before:content-[''] active:scale-95"
                                                    style={{ backgroundColor: primaryColor, color: primaryTextColor }}
                                                >
                                                    <Plus className="size-5" strokeWidth={1.7} />
                                                </button>
                                            ) : (
                                                <div className="relative z-10 flex shrink-0 flex-row items-center gap-1.5 self-center">
                                                    <button
                                                        type="button"
                                                        onClick={() => addToCart(meal)}
                                                        aria-label={`زيادة كمية ${meal.name}`}
                                                        className="flex size-9 items-center justify-center rounded-[10px]"
                                                        style={{ backgroundColor: primaryColor, color: primaryTextColor }}
                                                    >
                                                        <Plus className="size-4" strokeWidth={1.7} />
                                                    </button>
                                                    <span className="min-w-5 text-center text-[15px] font-semibold" aria-live="polite">
                                                        {quantity.toLocaleString("en-US")}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => decreaseFromCart(meal.id)}
                                                        aria-label={`تقليل كمية ${meal.name}`}
                                                        className="flex size-9 items-center justify-center rounded-[10px] border border-ui-line bg-white text-ui-ink"
                                                    >
                                                        <Minus className="size-4" strokeWidth={1.7} />
                                                    </button>
                                                </div>
                                            ))}
                                    </article>
                                );
                            })}
                        </div>
                    )}
                </section>
            </div>

            {/* Base UI dialog: moves focus into the sheet, keeps Tab inside it, closes on Escape and
                returns focus to the "View order" button. */}
            <DialogPrimitive.Root open={cartOpen} onOpenChange={setCartOpen}>
                {showCart && (
                    <div
                        className="fixed inset-x-0 bottom-0 z-40 border-t border-ui-line bg-white px-5 pt-4"
                        style={{ paddingBottom: "calc(16px + env(safe-area-inset-bottom))" }}
                    >
                        <div className="mx-auto max-w-140">
                            <DialogPrimitive.Trigger
                                className="flex h-13 w-full items-center justify-between gap-3 rounded-[10px] px-5"
                                style={{ backgroundColor: primaryColor, color: primaryTextColor }}
                            >
                                <span className="flex items-center gap-2 text-[15px] font-semibold">
                                    <ShoppingCart className="size-5" strokeWidth={1.7} />
                                    عرض الطلب
                                </span>
                                <span className="flex items-center gap-3">
                                    <span className="inline-flex h-7 items-center rounded-[14px] bg-white/20 px-3 text-xs font-semibold">
                                        {cartCount.toLocaleString("en-US")} عناصر
                                    </span>
                                    <span className="text-[15px] font-semibold">{formatPrice(cartTotal)}</span>
                                </span>
                            </DialogPrimitive.Trigger>
                        </div>
                    </div>
                )}

                <DialogPrimitive.Portal>
                    <DialogPrimitive.Backdrop className="fixed inset-0 z-50 bg-ui-scrim" />

                    <DialogPrimitive.Popup
                        dir="rtl"
                        className="fixed inset-x-0 bottom-0 z-50 max-h-[88dvh] overflow-y-auto rounded-t-[22px] bg-ui-menu-bg px-5 pt-6 text-ui-ink outline-none"
                        style={{ paddingBottom: "calc(20px + env(safe-area-inset-bottom))" }}
                    >
                        <div className="mx-auto w-full max-w-140">
                            <div className="flex items-start justify-between">
                                <div>
                                    <DialogPrimitive.Title className="text-[32px] font-semibold leading-tight">طلبك</DialogPrimitive.Title>
                                    <DialogPrimitive.Description className="mt-1 text-sm text-ui-muted">
                                        {table ? `طاولة ${table.number.toLocaleString("en-US")} · ` : ""}راجع طلبك قبل المتابعة
                                    </DialogPrimitive.Description>
                                </div>
                                <DialogPrimitive.Close
                                    aria-label="إغلاق سلة الطلب"
                                    className="flex size-10 items-center justify-center rounded-[10px] border border-ui-line bg-white text-ui-ink"
                                >
                                    <X className="size-5" strokeWidth={1.7} aria-hidden="true" />
                                </DialogPrimitive.Close>
                            </div>

                            <ul className="mt-6 space-y-4">
                                {cart.map((item) => {
                                    const image = mealImages.get(item.mealId);
                                    const lineTotal = (item.price ?? 0) * item.quantity;
                                    return (
                                        <li
                                            key={`${item.mealId}-${JSON.stringify(item.selectedOptions ?? [])}`}
                                            className="rounded-2xl border border-ui-line bg-white p-4"
                                        >
                                            <div className="flex gap-3">
                                                <div className="flex size-21 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-ui-admin-bg text-xs text-ui-muted">
                                                    {image ? <img src={image} alt="" className="size-full object-cover" /> : "وجبة"}
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <h3 className="text-[17px] font-semibold leading-snug">{item.name}</h3>
                                                    <p className="mt-1 text-[15px] font-semibold">
                                                        {formatPrice(lineTotal)}
                                                        {item.originalPrice !== undefined && item.originalPrice > (item.price ?? 0) && (
                                                            <span className="mr-2 text-xs font-normal text-ui-muted line-through">
                                                                {formatPrice(item.originalPrice * item.quantity)}
                                                            </span>
                                                        )}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-ui-line pt-4">
                                                <button
                                                    type="button"
                                                    onClick={() => removeItem(item.mealId, item.selectedOptions ?? [])}
                                                    className="text-sm font-semibold text-ui-accent hover:underline"
                                                >
                                                    إزالة
                                                </button>
                                                <div className="flex items-center gap-2" dir="ltr">
                                                    <button
                                                        type="button"
                                                        onClick={() => decreaseFromCart(item.mealId, item.selectedOptions ?? [])}
                                                        aria-label={
                                                            item.quantity === 1
                                                                ? `حذف ${item.name ?? "الوجبة"} من الطلب`
                                                                : `تقليل كمية ${item.name ?? "الوجبة"}`
                                                        }
                                                        className="flex size-9 items-center justify-center rounded-[10px] border border-ui-line bg-white text-ui-ink"
                                                    >
                                                        <Minus className="size-4" strokeWidth={1.7} aria-hidden="true" />
                                                    </button>
                                                    <span className="w-6 text-center text-[15px] font-semibold" aria-live="polite" aria-label={`الكمية ${item.quantity}`}>
                                                        {item.quantity.toLocaleString("en-US")}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            addItem({
                                                                mealId: item.mealId,
                                                                quantity: 1,
                                                                selectedOptions: item.selectedOptions,
                                                                name: item.name,
                                                                price: item.price,
                                                                originalPrice: item.originalPrice,
                                                            })
                                                        }
                                                        aria-label={`زيادة كمية ${item.name ?? "الوجبة"}`}
                                                        className="flex size-9 items-center justify-center rounded-[10px]"
                                                        style={{ backgroundColor: primaryColor, color: primaryTextColor }}
                                                    >
                                                        <Plus className="size-4" strokeWidth={1.7} aria-hidden="true" />
                                                    </button>
                                                </div>
                                            </div>
                                        </li>
                                    );
                                })}
                            </ul>

                            <div className="mt-6 flex items-center justify-between">
                                <span className="text-[15px] text-ui-muted">المجموع</span>
                                <span className="text-[26px] font-semibold" style={{ color: primaryColor }}>
                                    {formatPrice(cartTotal)}
                                </span>
                            </div>

                            {!acceptsOrders && (
                                <p className="mt-4 rounded-[10px] bg-amber-50 p-3 text-center text-sm font-semibold text-amber-800">
                                    {getUnavailableMessage(restaurant.availability?.reason)}
                                </p>
                            )}

                            <Link
                                aria-disabled={!acceptsOrders}
                                href={!acceptsOrders ? "#" : table ? `/t/${table.id}/checkout` : `/r/${slug}/checkout?slug=${slug}`}
                                onClick={() => setCartOpen(false)}
                                className={`mt-5 flex h-13.5 w-full items-center justify-center rounded-[10px] text-[15px] font-semibold ${acceptsOrders ? "" : "pointer-events-none opacity-50"}`}
                                style={{ backgroundColor: primaryColor, color: primaryTextColor }}
                            >
                                متابعة الطلب
                            </Link>
                        </div>
                    </DialogPrimitive.Popup>
                </DialogPrimitive.Portal>
            </DialogPrimitive.Root>
        </main>
    );
}
