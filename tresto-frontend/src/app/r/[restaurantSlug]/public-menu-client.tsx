"use client";

import { useEffect, useMemo, useRef, useState } from "react";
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
    getMealDiscountBadges,
    toMealActiveDiscount,
    toMealActiveDiscounts,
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
    /** Every active discount limited to some order types; missing on older API responses. */
    order_type_discounts?: ApiMealActiveDiscount[];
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

    const headerRef = useRef<HTMLElement>(null);
    const navRef = useRef<HTMLElement>(null);
    // True while a chip tap is smooth-scrolling, so the scroll-spy doesn't flash the sections passed on the way.
    const isJumpingRef = useRef(false);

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

    const refreshPrices = useOrderStore(
        (state) => state.refreshPrices
    );

    useEffect(() => {
        switchRestaurant(restaurant.id);
    }, [restaurant.id, switchRestaurant]);

    // Items saved in the cart keep the price they were added at; bring them up to the menu's
    // current prices (e.g. after a discount was added, removed or re-rounded).
    useEffect(() => {
        refreshPrices(Object.fromEntries(meals.map((meal) => [
            meal.id,
            {
                price: getEffectiveMealPrice({ price: Number(meal.price), discountedPrice: meal.discounted_price }),
                originalPrice: Number(meal.price),
            },
        ])));
    }, [meals, refreshPrices]);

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

        if (!normalizedSearch) {
            return meals;
        }

        return meals.filter((meal) =>
            meal.name
                .toLowerCase()
                .includes(normalizedSearch) ||
            meal.description
                ?.toLowerCase()
                .includes(normalizedSearch)
        );
    }, [meals, search]);

    // Every category with its meals, in the categories' own order. A category with no meals
    // (or none matching the search) is left out, so neither its section nor its chip is shown.
    const categorySections = useMemo(() => {
        const mealsByCategory = new Map<string, Meal[]>();

        for (const meal of filteredMeals) {
            const categoryMeals = mealsByCategory.get(meal.category_id);
            if (categoryMeals) {
                categoryMeals.push(meal);
            } else {
                mealsByCategory.set(meal.category_id, [meal]);
            }
        }

        return categories
            .filter((category) => mealsByCategory.has(category.id))
            .map((category) => ({
                category,
                meals: mealsByCategory.get(category.id)!,
            }));
    }, [categories, filteredMeals]);

    const visibleMealCount = categorySections.reduce(
        (total, section) => total + section.meals.length,
        0
    );

    /**
     * Distance from the top of the viewport to the scroll-spy line: just under the header and
     * the category nav. Chip jumps use the same line, so where a jump lands and which chip the
     * scroll-spy then picks always agree.
     */
    function getSpyLineTop() {
        const headerHeight = headerRef.current?.offsetHeight ?? 0;
        const navHeight = navRef.current?.offsetHeight ?? 0;
        return headerHeight + navHeight + 8;
    }

    /**
     * Category chips don't filter the list: every section stays rendered and the chip
     * scrolls the page to that section's id ("all" goes back to the top of the menu).
     */
    function scrollToCategory(categoryId: string) {
        setSelectedCategory(categoryId);

        const target = document.getElementById(
            categoryId === "all" ? "menu-top" : `category-${categoryId}`
        );
        if (!target) {
            return;
        }

        const lineTop = getSpyLineTop();
        // A section lands with the line just inside its top edge; the menu's top lands on the
        // line, which keeps the first section clearly below it so "all" stays selected.
        const landingOffset = categoryId === "all" ? lineTop : lineTop - 4;
        const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
        const top = Math.min(
            Math.max(target.getBoundingClientRect().top + window.scrollY - landingOffset, 0),
            maxScroll
        );
        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

        // Hold the scroll-spy while the page travels, so the sections passed on the way don't flash.
        isJumpingRef.current = true;
        let fallback = 0;
        const endJump = () => {
            window.removeEventListener("scrollend", onScrollEnd);
            window.clearTimeout(fallback);
            isJumpingRef.current = false;
        };
        // The observer reports the final position just after scrollend, so release a moment later.
        const onScrollEnd = () => {
            window.clearTimeout(fallback);
            fallback = window.setTimeout(endJump, 150);
        };

        if (Math.abs(top - window.scrollY) < 1) {
            endJump(); // Already there: no scroll, so no scrollend.
            return;
        }

        // Typed as plain object: TS assumes every browser has scrollend, older Safari does not.
        if ("onscrollend" in (window as object)) {
            window.addEventListener("scrollend", onScrollEnd);
        } else {
            fallback = window.setTimeout(endJump, 1000);
        }

        window.scrollTo({ top, behavior: reduceMotion ? "auto" : "smooth" });
    }

    /**
     * Scroll-spy: the chip follows the section being read. The observer watches a 1px line just
     * under the sticky header and the nav; the section that line falls inside is the active one.
     */
    useEffect(() => {
        if (categorySections.length === 0) {
            return;
        }

        const sectionIds = categorySections.map(({ category }) => category.id);
        const elements = sectionIds
            .map((id) => document.getElementById(`category-${id}`))
            .filter((element): element is HTMLElement => element !== null);

        const onLine = new Set<string>();
        let observer: IntersectionObserver | null = null;

        function observe() {
            observer?.disconnect();
            onLine.clear();

            const lineTop = getSpyLineTop();
            // Shrink the viewport to one line: lineTop from the top, the rest cut off from the bottom.
            const bottomMargin = Math.max(window.innerHeight - lineTop - 1, 0);

            observer = new IntersectionObserver(
                (entries) => {
                    for (const entry of entries) {
                        const id = entry.target.id.replace("category-", "");
                        if (entry.isIntersecting) {
                            onLine.add(id);
                        } else {
                            onLine.delete(id);
                        }
                    }

                    if (isJumpingRef.current) {
                        return;
                    }

                    const current = sectionIds.find((id) => onLine.has(id));
                    if (current) {
                        setSelectedCategory(current);
                    } else if (elements[0] && elements[0].getBoundingClientRect().top > lineTop) {
                        // Above the first section: back to "all". In the gap between two sections, keep the current chip.
                        setSelectedCategory("all");
                    }
                },
                { rootMargin: `-${lineTop}px 0px -${bottomMargin}px 0px` }
            );

            elements.forEach((element) => observer!.observe(element));
        }

        observe();
        // The line is measured in pixels, so it is re-placed when the viewport height changes.
        window.addEventListener("resize", observe);

        return () => {
            window.removeEventListener("resize", observe);
            observer?.disconnect();
        };
    }, [categorySections]);

    // Keep the active chip visible inside the horizontally scrolling nav, without moving the page.
    useEffect(() => {
        const nav = navRef.current;
        const chip = nav?.querySelector<HTMLElement>(`[data-category-id="${selectedCategory}"]`);
        if (!nav || !chip) {
            return;
        }

        const navRect = nav.getBoundingClientRect();
        const chipRect = chip.getBoundingClientRect();
        const padding = 20;
        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const behavior = reduceMotion ? "auto" : "smooth";

        if (chipRect.left < navRect.left + padding) {
            nav.scrollBy({ left: chipRect.left - navRect.left - padding, behavior });
        } else if (chipRect.right > navRect.right - padding) {
            nav.scrollBy({ left: chipRect.right - navRect.right + padding, behavior });
        }
    }, [selectedCategory]);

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
        const isPriceLowered = finalPrice < originalPrice;
        const badges = getMealDiscountBadges(
            toMealActiveDiscount(meal.active_discount),
            meal.order_type_discounts ? toMealActiveDiscounts(meal.order_type_discounts) : undefined
        );

        return {
            originalPrice,
            finalPrice,
            isPriceLowered,
            // The discount that lowered the price; its short badge sits on the image.
            allTypesDiscount: isPriceLowered ? badges.allTypes : null,
            // Discounts limited to some order types keep their badges without a lowered price.
            orderTypeDiscounts: badges.orderTypeLimited,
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

    function renderMealCard(meal: Meal) {
        const quantity = getMealQuantity(meal.id);
        const { originalPrice, finalPrice, isPriceLowered, allTypesDiscount, orderTypeDiscounts } = getMealPricing(meal);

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

                    {/* Only the short all-types badge ("خصم 20%") fits on the image; it is still capped to the image width. */}
                    {allTypesDiscount && meal.is_available && (
                        <span
                            className="absolute right-1.5 top-1.5 inline-flex h-5 max-w-[calc(100%-0.75rem)] items-center truncate rounded-[10px] px-2 text-[10px] font-semibold"
                            style={{ backgroundColor: primaryColor, color: primaryTextColor }}
                        >
                            <span className="truncate">{getDiscountBadgeLabel(allTypesDiscount)}</span>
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

                    {/* Order-type badges ("خصم 1,000 د.ع للتوصيل") are too long for the image, and a meal
                        can have one per order type, so they wrap here under the name. */}
                    {orderTypeDiscounts.length > 0 && meal.is_available && (
                        <div className="mt-1.5 flex flex-wrap gap-1">
                            {orderTypeDiscounts.map((discount, index) => (
                                <span
                                    key={index}
                                    className="inline-flex min-h-5 items-center rounded-lg px-2 py-0.5 text-[11px] font-semibold leading-4"
                                    style={{ color: primaryColor, backgroundColor: `${primaryColor}14` }}
                                >
                                    {getDiscountBadgeLabel(discount)}
                                </span>
                            ))}
                        </div>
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
            <header ref={headerRef} className="sticky top-0 z-30 border-b border-ui-line bg-ui-menu-bg">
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

                <nav ref={navRef} aria-label="الفئات" className="sticky top-17 z-20 -mx-5 mt-4 flex gap-2 overflow-x-auto bg-ui-menu-bg px-5 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {[{ id: "all", name: "الكل" }, ...(loadingCategories ? [] : categorySections.map((section) => section.category))].map((category) => {
                        const active = selectedCategory === category.id;
                        return (
                            <button
                                key={category.id}
                                type="button"
                                data-category-id={category.id}
                                aria-pressed={active}
                                onClick={() => scrollToCategory(category.id)}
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

                <section id="menu-top" className="mt-7 scroll-mt-21" aria-live="polite">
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
                                    null
                                )}
                            </p>
                        </div>
                        {!loadingMeals && (
                            <span className="shrink-0 text-xs text-ui-muted">
                                {visibleMealCount.toLocaleString("en-US")} وجبة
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
                    ) : categorySections.length === 0 ? (
                        <div className="flex min-h-59.5 flex-col items-center justify-center rounded-[18px] bg-ui-cream px-6 py-10 text-center">
                            <h3 className="text-[25px] font-semibold">لم نجد ما تبحث عنه</h3>
                            <p className="mt-2 text-base text-ui-muted">جرب البحث باسم وجبة أخرى أو اختر فئة مختلفة.</p>
                            <button
                                type="button"
                                onClick={() => {
                                    setSearch("");
                                    scrollToCategory("all");
                                }}
                                className="mt-6 inline-flex h-11.5 items-center justify-center rounded-[10px] border border-ui-line bg-white px-6 text-[15px] font-semibold text-ui-ink"
                            >
                                العودة إلى القائمة
                            </button>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 gap-7">
                            {categorySections.map(({ category, meals: categoryMeals }) => (
                                // scroll-mt keeps the section heading clear of the sticky header when jumped to.
                                <section
                                    key={category.id}
                                    id={`category-${category.id}`}
                                    aria-labelledby={`category-${category.id}-title`}
                                    className="scroll-mt-21"
                                >
                                    <h3 id={`category-${category.id}-title`} className="mb-3 text-lg font-semibold">
                                        {category.name}
                                    </h3>
                                    <div className="grid grid-cols-1 gap-3">
                                        {categoryMeals.map(renderMealCard)}
                                    </div>
                                </section>
                            ))}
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
