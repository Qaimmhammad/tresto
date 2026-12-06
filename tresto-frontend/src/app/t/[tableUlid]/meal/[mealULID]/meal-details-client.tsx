"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
    ArrowRight,
    Minus,
    Plus,
    ShoppingBag,
    X,
} from "lucide-react";

import MealModel, {
    MealOption,
} from "@/models/meal-model";
import { useOrderStore } from "@/app/stores/use-order-store";
import {
    getDiscountBadgeLabel,
    getEffectiveMealPrice,
} from "@/helpers/meal-discount";

type MealDetailsClientProps = {
    meal: MealModel;
    tableUlid: string;
};

export default function MealDetailsClient({
    meal,
    tableUlid,
}: MealDetailsClientProps) {

    const [selectedOptions, setSelectedOptions] =
        useState<MealOption[]>([]);
    const [quantity, setQuantity] = useState(1);
    const [cartOpen, setCartOpen] = useState(false);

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

    const cartTotal = useOrderStore(
        (state) => state.getCartTotal()
    );

    const primaryColor = "#B42318";
    const primaryTextColor = "#FFFFFF";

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

    const unitPrice =
        discountedMealPrice + optionsTotal;

    const originalUnitPrice =
        originalMealPrice + optionsTotal;

    const totalPrice = unitPrice * quantity;

    console.log("========== MEAL DETAILS ==========");
    console.log("meal:", meal);
    console.log("meal.options:", meal.options);
    console.log("cart:", cart);
    console.log("cart is array:", Array.isArray(cart));
    console.log("cartTotal:", cartTotal);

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
    }

    function decreaseFromCart(
        mealId: string,
        options: MealOption[] = []
    ) {
        const item = cart.find(
            (item) =>
                item.mealId === mealId &&
                JSON.stringify(
                    item.selectedOptions ?? []
                ) === JSON.stringify(options)
        );

        if (!item) {
            return;
        }

        if (item.quantity <= 1) {
            removeItem(mealId, options);
            return;
        }

        updateQuantity(
            mealId,
            item.quantity - 1,
            options
        );
    }

    function formatPrice(price: number) {
        return `${price.toLocaleString("ar-IQ")} د.ع`;
    }

    return (
        <>
            <div className="mx-auto w-full max-w-[600px] px-5 pb-32 pt-5 text-ui-ink">
                <Link
                    href={`/t/${tableUlid}`}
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
                                {formatPrice(
                                    discountedMealPrice
                                )}
                            </span>

                            {hasDiscount && meal.activeDiscount && (
                                <>
                                    <span className="text-base text-ui-muted line-through">
                                        {formatPrice(
                                            originalMealPrice
                                        )}
                                    </span>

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
                                                    disabled={
                                                        !meal.isAvailable
                                                    }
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
                                                        {formatPrice(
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
                                    disabled={
                                        !meal.isAvailable
                                    }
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
                                    disabled={
                                        !meal.isAvailable
                                    }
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
                            <span className="flex items-center gap-2">
                                <ShoppingBag className="h-5 w-5" strokeWidth={1.7} />
                                إضافة إلى الطلب
                            </span>
                            <span className="flex items-baseline gap-2">
                                {hasDiscount && (
                                    <span className="text-xs font-normal line-through opacity-75">
                                        {formatPrice(originalUnitPrice * quantity)}
                                    </span>
                                )}
                                {formatPrice(totalPrice)}
                            </span>
                        </button>
                    </div>
                </div>
            </div>

            {cart.length > 0 && (
                <div className="mx-auto flex w-[calc(100%-40px)] max-w-[560px] items-center justify-between rounded-[14px] border border-ui-line bg-white p-4">
                    <span className="text-sm font-semibold text-gray-600">
                        الإجمالي
                    </span>

                    <span className="text-xl font-semibold text-ui-accent">
                        {formatPrice(cartTotal)}
                    </span>
                </div>
            )}
            
            {cartOpen && (
                <div
                    className="fixed inset-0 z-50 bg-ui-scrim"
                    onClick={() =>
                        setCartOpen(false)
                    }
                >
                    <div
                        className="absolute bottom-0 left-0 right-0 max-h-[85vh] overflow-y-auto rounded-t-[22px] bg-ui-menu-bg p-5"
                        onClick={(event) =>
                            event.stopPropagation()
                        }
                    >
                        <div className="mx-auto w-full max-w-3xl">
                            <div className="flex items-center justify-between">
                                <div>
                                    <h2 className="text-xl font-semibold text-gray-950">
                                        طلبك
                                    </h2>

                                    <p className="mt-1 text-xs font-semibold text-gray-500">
                                        راجع طلبك قبل المتابعة
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    onClick={() =>
                                        setCartOpen(
                                            false
                                        )
                                    }
                                    className="flex size-10 items-center justify-center rounded-[10px] border border-ui-line bg-white text-ui-ink"
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </div>

                            <div className="mt-6 space-y-3">
                                {cart.map(
                                    (item) => (
                                        <div
                                            key={`${item.mealId}-${(
                                                item.selectedOptions ??
                                                []
                                            )
                                                .map(
                                                    (
                                                        option
                                                    ) =>
                                                        `${option.name}-${option.price}`
                                                )
                                                .sort()
                                                .join(
                                                    "|"
                                                )}`}
                                            className="rounded-2xl border border-ui-line bg-white p-4"
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className="flex size-[84px] shrink-0 items-center justify-center rounded-xl bg-ui-admin-bg text-xs text-ui-muted">
                                                    وجبة
                                                </div>

                                                <div className="min-w-0 flex-1">
                                                    <h3 className="truncate text-sm font-semibold text-gray-950">
                                                        {
                                                            item.name
                                                        }
                                                    </h3>

                                                    <p
                                                        className="mt-1 text-sm font-semibold"
                                                        style={{
                                                            color: primaryColor,
                                                        }}
                                                    >
                                                        {formatPrice(
                                                            item.price ??
                                                            0
                                                        )}
                                                    </p>
                                                </div>

                                                <div className="flex items-center gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            addItem({
                                                                ...item,
                                                                quantity: 1,
                                                            })
                                                        }
                                                        className="flex size-9 items-center justify-center rounded-[10px] text-white"
                                                        style={{
                                                            backgroundColor:
                                                                primaryColor,
                                                        }}
                                                    >
                                                        <Plus className="h-4 w-4" />
                                                    </button>

                                                    <span className="w-5 text-center text-sm font-semibold">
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
                                                        className="flex size-9 items-center justify-center rounded-[10px] border border-ui-line bg-white text-ui-ink"
                                                    >
                                                        <Minus className="h-4 w-4" />
                                                    </button>
                                                </div>
                                            </div>

                                            {item.selectedOptions &&
                                                item
                                                    .selectedOptions
                                                    .length >
                                                0 && (
                                                    <div className="mt-3 border-t border-gray-200 pt-3">
                                                        <div className="flex flex-wrap gap-2">
                                                            {item.selectedOptions.map(
                                                                (
                                                                    option
                                                                ) => (
                                                                    <span
                                                                        key={`${option.name}-${option.price}`}
                                                                        className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-gray-600"
                                                                    >
                                                                        {
                                                                            option.name
                                                                        }{" "}
                                                                        +
                                                                        {formatPrice(
                                                                            Number(
                                                                                option.price
                                                                            )
                                                                        )}
                                                                    </span>
                                                                )
                                                            )}
                                                        </div>
                                                    </div>
                                                )}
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
                                        className="text-xl font-semibold"
                                        style={{
                                            color: primaryColor,
                                        }}
                                    >
                                        {formatPrice(
                                            cartTotal
                                        )}
                                    </span>
                                </div>

                                <Link
                                    href={`/t/${tableUlid}/checkout`}
                                    onClick={() =>
                                        setCartOpen(
                                            false
                                        )
                                    }
                                    className="mt-5 flex h-[54px] w-full items-center justify-center rounded-[10px] text-[15px] font-semibold"
                                    style={{
                                        backgroundColor:
                                            primaryColor,
                                        color: primaryTextColor,
                                    }}
                                >
                                    متابعة الطلب
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}