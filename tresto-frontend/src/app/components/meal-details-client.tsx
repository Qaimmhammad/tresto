"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
    ArrowRight,
    Check,
    Minus,
    Plus,
    ShoppingBag,
    ShoppingCart,
} from "lucide-react";

import MealModel, {
    MealOption,
} from "@/models/meal-model";
import { useOrderStore } from "@/app/stores/use-order-store";
import {
    formatIqd,
    getDiscountBadgeLabel,
    getEffectiveMealPrice,
    isOrderTypeLimitedDiscount,
} from "@/helpers/meal-discount";

type MealDetailsClientProps = {
    meal: MealModel;
    /** The menu this meal belongs to: /r/{slug} or /t/{table}. */
    menuHref: string;
    /** False while the restaurant is closed: the meal is shown, but nothing can be ordered. */
    acceptsOrders: boolean;
    unavailableMessage: string;
};

/**
 * Meal page shared by the public menu (/r) and the table menu (/t).
 * After adding, the customer goes back to the menu with "متابعة الطلب" to keep ordering or check out.
 */
export default function MealDetailsClient({
    meal,
    menuHref,
    acceptsOrders,
    unavailableMessage,
}: MealDetailsClientProps) {
    const [selectedOptions, setSelectedOptions] =
        useState<MealOption[]>([]);
    const [quantity, setQuantity] = useState(1);
    const [justAdded, setJustAdded] = useState(false);

    const cart = useOrderStore(
        (state) => state.cart
    );

    const addItem = useOrderStore(
        (state) => state.addItem
    );

    const cartTotal = useOrderStore(
        (state) => state.getCartTotal()
    );

    const cartCount = cart.reduce(
        (total, item) => total + item.quantity,
        0
    );

    const canOrder = acceptsOrders && meal.isAvailable;

    const primaryColor = "#B42318";
    const primaryTextColor = "#FFFFFF";

    // "تمت الإضافة" stays on the button briefly after each add.
    useEffect(() => {
        if (!justAdded) {
            return;
        }

        const timer = window.setTimeout(() => setJustAdded(false), 1500);

        return () => window.clearTimeout(timer);
    }, [justAdded]);

    const optionsTotal = useMemo(
        () =>
            selectedOptions.reduce(
                (total, option) =>
                    total + Number(option.price),
                0
            ),
        [selectedOptions]
    );

    const originalMealPrice = Number(meal.price);
    const discountedMealPrice = getEffectiveMealPrice(meal);
    const hasDiscount =
        discountedMealPrice < originalMealPrice &&
        Boolean(meal.activeDiscount);
    // A discount limited to some order types keeps its badge but not a lowered price:
    // the customer only picks the order type at checkout.
    const showDiscountBadge =
        hasDiscount || isOrderTypeLimitedDiscount(meal.activeDiscount);

    const unitPrice =
        discountedMealPrice + optionsTotal;

    const originalUnitPrice =
        originalMealPrice + optionsTotal;

    const totalPrice = unitPrice * quantity;

    function toggleOption(option: MealOption) {
        setSelectedOptions((current) => {
            const exists = current.some(
                (item) =>
                    item.name === option.name &&
                    Number(item.price) ===
                    Number(option.price)
            );

            if (exists) {
                return current.filter(
                    (item) =>
                        !(
                            item.name === option.name &&
                            Number(item.price) ===
                            Number(option.price)
                        )
                );
            }

            return [...current, option];
        });
    }

    function handleAddToCart() {
        if (!canOrder) {
            return;
        }

        addItem({
            mealId: meal.id,
            quantity,
            selectedOptions,
            name: meal.name,
            price: unitPrice,
            originalPrice: hasDiscount
                ? originalUnitPrice
                : undefined,
        });

        setQuantity(1);
        setSelectedOptions([]);
        setJustAdded(true);
    }

    return (
        <>
            <div className="mx-auto w-full max-w-[600px] px-5 pb-32 pt-5 text-ui-ink">
                <Link
                    href={menuHref}
                    className="mb-5 inline-flex h-[38px] items-center gap-2 rounded-[10px] border border-ui-line bg-white px-3 text-sm font-semibold text-ui-ink"
                >
                    <ArrowRight className="h-4 w-4" />
                    العودة للقائمة
                </Link>

                <div>
                    {meal.imageUrl && (
                        <div className="relative aspect-[390/270] overflow-hidden rounded-[22px] bg-ui-admin-bg">
                            <img
                                src={meal.imageUrl}
                                alt={meal.name}
                                className="h-full w-full object-cover object-center"
                            />

                            {!meal.isAvailable && (
                                <div className="absolute inset-0 flex items-center justify-center bg-ui-scrim">
                                    <span className="inline-flex h-7 items-center rounded-[14px] bg-white px-3 text-xs font-semibold text-ui-ink">
                                        غير متوفر حالياً
                                    </span>
                                </div>
                            )}
                        </div>
                    )}

                    <div className="pt-6">
                        <h1 className="text-[28px] font-semibold leading-tight sm:text-[32px]">
                            {meal.name}
                        </h1>

                        {meal.description && (
                            <p className="mt-3 text-base leading-7 text-ui-muted">
                                {meal.description}
                            </p>
                        )}

                        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1">
                            <span
                                className="text-[27px] font-semibold"
                                style={{
                                    color: primaryColor,
                                }}
                            >
                                {formatIqd(
                                    discountedMealPrice
                                )}
                            </span>

                            {showDiscountBadge && meal.activeDiscount && (
                                <>
                                    {hasDiscount && (
                                        <span className="text-base text-ui-muted line-through">
                                            {formatIqd(
                                                originalMealPrice
                                            )}
                                        </span>
                                    )}

                                    <span
                                        className="inline-flex h-7 items-center rounded-[14px] px-3 text-xs font-semibold"
                                        style={{
                                            backgroundColor:
                                                primaryColor,
                                            color: primaryTextColor,
                                        }}
                                    >
                                        {getDiscountBadgeLabel(
                                            meal.activeDiscount
                                        )}
                                    </span>
                                </>
                            )}
                        </div>

                        {meal.options.length > 0 && (
                            <div className="mt-7">
                                <h2 className="text-lg font-semibold">
                                    الإضافات
                                </h2>

                                <div className="mt-3 space-y-2">
                                    {meal.options.map(
                                        (option) => {
                                            const selected =
                                                selectedOptions.some(
                                                    (item) =>
                                                        item.name ===
                                                        option.name &&
                                                        Number(
                                                            item.price
                                                        ) ===
                                                        Number(
                                                            option.price
                                                        )
                                                );

                                            return (
                                                <button
                                                    key={`${option.name}-${option.price}`}
                                                    type="button"
                                                    onClick={() =>
                                                        toggleOption(
                                                            option
                                                        )
                                                    }
                                                    disabled={!canOrder}
                                                    className={`flex min-h-[46px] w-full items-center justify-between rounded-[10px] border px-4 py-2.5 text-start transition ${selected
                                                            ? "border-[var(--primary)] bg-ui-context-bg"
                                                            : "border-ui-line bg-white"
                                                        }`}
                                                >
                                                    <div className="flex items-center gap-3">
                                                        <div
                                                            className={`flex h-5 w-5 items-center justify-center rounded-full border ${selected
                                                                    ? "border-[var(--primary)] bg-[var(--primary)]"
                                                                    : "border-gray-300"
                                                                }`}
                                                        >
                                                            {selected && (
                                                                <div className="h-2 w-2 rounded-full bg-white" />
                                                            )}
                                                        </div>

                                                        <span className="text-[15px] font-semibold text-ui-ink">
                                                            {
                                                                option.name
                                                            }
                                                        </span>
                                                    </div>

                                                    <span className="text-sm text-ui-muted">
                                                        +
                                                        {formatIqd(
                                                            Number(
                                                                option.price
                                                            )
                                                        )}
                                                    </span>
                                                </button>
                                            );
                                        }
                                    )}
                                </div>
                            </div>
                        )}

                        {acceptsOrders && (
                            <div className="mt-7 flex items-center justify-between rounded-[14px] border border-ui-line bg-white p-4">
                                <span className="text-[15px] font-semibold">
                                    الكمية
                                </span>

                                <div className="flex items-center gap-3" dir="ltr">
                                    <button
                                        type="button"
                                        onClick={() =>
                                            setQuantity(
                                                (current) =>
                                                    Math.max(
                                                        1,
                                                        current - 1
                                                    )
                                            )
                                        }
                                        disabled={!canOrder}
                                        aria-label={`تقليل كمية ${meal.name}`}
                                        className="flex size-10 items-center justify-center rounded-[10px] border border-ui-line bg-white text-ui-ink disabled:opacity-50"
                                    >
                                        <Minus className="h-4 w-4" aria-hidden="true" />
                                    </button>

                                    <span className="w-6 text-center text-[15px] font-semibold" aria-live="polite">
                                        {quantity}
                                    </span>

                                    <button
                                        type="button"
                                        onClick={() =>
                                            setQuantity(
                                                (current) =>
                                                    current + 1
                                            )
                                        }
                                        disabled={!canOrder}
                                        aria-label={`زيادة كمية ${meal.name}`}
                                        className="flex size-10 items-center justify-center rounded-[10px] text-white disabled:opacity-50"
                                        style={{
                                            backgroundColor:
                                                primaryColor,
                                        }}
                                    >
                                        <Plus className="h-4 w-4" aria-hidden="true" />
                                    </button>
                                </div>
                            </div>
                        )}

                        {acceptsOrders ? (
                            <button
                                type="button"
                                onClick={handleAddToCart}
                                disabled={!meal.isAvailable}
                                className="mt-6 flex h-14 w-full items-center justify-between gap-3 rounded-[10px] px-5 text-[15px] font-semibold disabled:cursor-not-allowed disabled:opacity-50"
                                style={{
                                    backgroundColor: primaryColor,
                                    color: primaryTextColor,
                                }}
                            >
                                <span className="flex items-center gap-2" aria-live="polite">
                                    {justAdded ? (
                                        <>
                                            <Check className="h-5 w-5" strokeWidth={2} />
                                            تمت الإضافة
                                        </>
                                    ) : (
                                        <>
                                            <ShoppingBag className="h-5 w-5" strokeWidth={1.7} />
                                            إضافة إلى الطلب
                                        </>
                                    )}
                                </span>
                                <span className="flex items-baseline gap-2">
                                    {hasDiscount && (
                                        <span className="text-xs font-normal line-through opacity-75">
                                            {formatIqd(originalUnitPrice * quantity)}
                                        </span>
                                    )}
                                    {formatIqd(totalPrice)}
                                </span>
                            </button>
                        ) : (
                            <p
                                role="status"
                                className="mt-6 rounded-[10px] border border-amber-200 bg-amber-50 p-4 text-center text-sm font-semibold text-amber-800"
                            >
                                {unavailableMessage}
                            </p>
                        )}
                    </div>
                </div>
            </div>

            {acceptsOrders && cartCount > 0 && (
                <div
                    className="fixed inset-x-0 bottom-0 z-40 border-t border-ui-line bg-white px-5 pt-4"
                    style={{ paddingBottom: "calc(16px + env(safe-area-inset-bottom))" }}
                >
                    <div className="mx-auto max-w-[560px]">
                        <Link
                            href={menuHref}
                            className="flex h-[52px] w-full items-center justify-between gap-3 rounded-[10px] px-5"
                            style={{ backgroundColor: primaryColor, color: primaryTextColor }}
                        >
                            <span className="flex items-center gap-2 text-[15px] font-semibold">
                                <ShoppingCart className="size-5" strokeWidth={1.7} />
                                متابعة الطلب
                            </span>
                            <span className="flex items-center gap-3">
                                <span className="inline-flex h-7 items-center rounded-[14px] bg-white/20 px-3 text-xs font-semibold">
                                    {cartCount.toLocaleString("en-US")} عناصر
                                </span>
                                <span className="text-[15px] font-semibold">{formatIqd(cartTotal)}</span>
                            </span>
                        </Link>
                    </div>
                </div>
            )}
        </>
    );
}
