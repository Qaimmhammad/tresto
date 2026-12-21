"use client";

import { callAction } from "@/helpers/action-result";

import { useEffect, useMemo, useState } from "react";
import { Check, Loader2, TicketPercent, X } from "lucide-react";
import type { OrderItemPayload } from "@/app/stores/use-order-store";
import type { OrderQuote } from "@/api/orders/orders";
import { quoteOrderAction } from "@/app/stores/quote-order-action";
import { formatIqd } from "@/helpers/meal-discount";
import type { OrderType } from "@/models/restaurant-account";

type PromoCodeSectionProps = {
    restaurantId: string | null;
    items: OrderItemPayload[];
    /** Meal discounts and promo codes can be limited to some order types, so totals depend on it. */
    orderType: OrderType;
    customerPhoneNumber: string;
    appliedCode: string | null;
    onAppliedCodeChange: (code: string | null) => void;
    /** Called when the code needs a phone number (per-customer usage limit). */
    onPhoneRequired: () => void;
    /** A promo error coming from the order submission, shown under the input. */
    submitError?: string | null;
    /** Delivery orders: the chosen branch + area. The fee shown comes from the backend quote. */
    delivery?: { branchId: string; areaId: string; fee: number } | null;
    /** Receives the quote currently shown (null while none matches), so the page can price each line from it. */
    onQuoteChange?: (quote: OrderQuote | null) => void;
};

function normalizeCode(code: string): string {
    return code.trim().toUpperCase();
}

/**
 * Promo code input plus the order totals. Totals come from the backend quote endpoint;
 * the local cart prices are only used as a fallback while the quote is loading.
 */
export default function PromoCodeSection({
    restaurantId,
    items,
    orderType,
    customerPhoneNumber,
    appliedCode,
    onAppliedCodeChange,
    onPhoneRequired,
    submitError = null,
    delivery = null,
    onQuoteChange,
}: PromoCodeSectionProps) {
    const [codeInput, setCodeInput] = useState(appliedCode ?? "");
    const [isApplying, setIsApplying] = useState(false);
    const [promoError, setPromoError] = useState<string | null>(null);
    // The quote remembers which delivery choice it was made for, so a quote for another area
    // (or none) is never shown while the new one loads.
    const [quoteState, setQuoteState] = useState<{ quote: OrderQuote; deliveryKey: string } | null>(null);
    const [unavailableMessage, setUnavailableMessage] = useState<string | null>(null);

    const quoteItems = useMemo(
        () =>
            items.map((item) => ({
                mealId: item.mealId,
                quantity: item.quantity,
                selectedOptions: item.selectedOptions,
            })),
        [items]
    );

    const itemsKey = JSON.stringify(quoteItems);
    // Identifies what a quote was made for (order type + delivery choice), so a quote for another
    // order type or area is never shown while the new one loads.
    const deliveryKey = `${orderType}|${delivery ? `${delivery.branchId}:${delivery.areaId}` : ""}`;
    const deliveryQuoteFields = {
        orderType,
        ...(delivery ? { branchId: delivery.branchId, deliveryAreaId: delivery.areaId } : {}),
    };

    const localTotals = useMemo(() => {
        const subtotal = items.reduce(
            (total, item) => total + (item.originalPrice ?? item.price ?? 0) * item.quantity,
            0
        );
        const totalPrice = items.reduce(
            (total, item) => total + (item.price ?? 0) * item.quantity,
            0
        );

        const deliveryFee = delivery?.fee ?? 0;

        return {
            subtotal,
            mealDiscountTotal: subtotal - totalPrice,
            promoDiscountAmount: 0,
            deliveryFee,
            totalPrice: totalPrice + deliveryFee,
        };
    }, [items, delivery?.fee]);

    /**
     * Re-price the cart on the server whenever the cart or the applied code changes.
     */
    useEffect(() => {
        if (!restaurantId || quoteItems.length === 0) {
            return;
        }

        let isCancelled = false;

        const timeoutId = setTimeout(async () => {
            const result = await callAction(() => quoteOrderAction(restaurantId, {
                items: quoteItems,
                promoCode: appliedCode,
                customerPhoneNumber: customerPhoneNumber || null,
                ...deliveryQuoteFields,
            }));

            if (isCancelled) {
                return;
            }

            if (result.success) {
                setQuoteState({ quote: result.quote, deliveryKey });
                setUnavailableMessage(null);
                return;
            }

            if (result.field === "restaurant_unavailable") {
                setUnavailableMessage(result.message);
                setQuoteState(null);
                return;
            }

            if (appliedCode && (result.field === "promo_code" || result.field === "customer_phone_number")) {
                setPromoError(result.message);
                onAppliedCodeChange(null);
                return;
            }

            setQuoteState(null);
        }, 300);

        return () => {
            isCancelled = true;
            clearTimeout(timeoutId);
        };
        // The phone number is sent with the quote but intentionally does not trigger re-quoting.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [restaurantId, itemsKey, appliedCode, deliveryKey]);

    async function applyCode() {
        const code = normalizeCode(codeInput);

        if (!code) {
            setPromoError("يرجى إدخال كود الخصم.");
            return;
        }

        if (!restaurantId) {
            setPromoError("تعذر التحقق من الكود حالياً. أعد فتح قائمة المطعم ثم حاول مجدداً.");
            return;
        }

        setIsApplying(true);
        setPromoError(null);

        const result = await callAction(() => quoteOrderAction(restaurantId, {
            items: quoteItems,
            promoCode: code,
            customerPhoneNumber: customerPhoneNumber || null,
            ...deliveryQuoteFields,
        }));

        setIsApplying(false);

        if (!result.success) {
            setPromoError(result.message);

            if (result.field === "customer_phone_number") {
                onPhoneRequired();
            }

            return;
        }

        setQuoteState({ quote: result.quote, deliveryKey });
        setCodeInput(code);
        onAppliedCodeChange(code);
    }

    function removeCode() {
        setPromoError(null);
        setCodeInput("");
        onAppliedCodeChange(null);
    }

    const quote = quoteState?.deliveryKey === deliveryKey ? quoteState.quote : null;
    const totals = quote ?? localTotals;

    useEffect(() => {
        onQuoteChange?.(quote);
    }, [quote, onQuoteChange]);
    const displayedError = promoError ?? submitError;

    return (
        <div className="space-y-4">
            {unavailableMessage && (
                <p role="alert" className="rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-800">
                    {unavailableMessage}
                </p>
            )}

            <div className="space-y-2">
                <label
                    htmlFor="promo-code"
                    className="flex items-center gap-1 text-xs font-semibold text-muted-foreground"
                >
                    <TicketPercent className="h-3.5 w-3.5" />
                    كود الخصم (اختياري)
                </label>

                {appliedCode ? (
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-green-200 bg-green-50 p-3">
                        <div className="flex min-w-0 items-center gap-2 text-sm text-green-800">
                            <Check className="h-4 w-4 shrink-0" />
                            <span className="truncate">
                                تم تطبيق الكود{" "}
                                <span dir="ltr" className="font-mono font-semibold tracking-wider">
                                    {appliedCode}
                                </span>
                            </span>
                        </div>

                        <button
                            type="button"
                            onClick={removeCode}
                            className="flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-green-800 hover:bg-green-100"
                        >
                            <X className="h-3.5 w-3.5" />
                            إزالة
                        </button>
                    </div>
                ) : (
                    <div className="flex gap-2">
                        <input
                            id="promo-code"
                            type="text"
                            value={codeInput}
                            onChange={(event) => {
                                setCodeInput(event.target.value.toUpperCase().replace(/\s/g, ""));
                                setPromoError(null);
                            }}
                            onKeyDown={(event) => {
                                if (event.key === "Enter") {
                                    event.preventDefault();
                                    applyCode();
                                }
                            }}
                            placeholder="أدخل الكود هنا"
                            maxLength={50}
                            autoComplete="off"
                            className="min-w-0 flex-1 rounded-xl border bg-muted/40 p-3 text-sm font-mono tracking-wider focus:outline-none focus:ring-2 focus:ring-primary placeholder:font-sans placeholder:tracking-normal"
                        />

                        <button
                            type="button"
                            onClick={applyCode}
                            disabled={isApplying || items.length === 0}
                            className="flex shrink-0 items-center gap-2 rounded-[10px] border border-primary px-5 text-sm font-semibold text-primary transition-colors hover:bg-primary/10 disabled:opacity-50"
                        >
                            {isApplying && <Loader2 className="h-4 w-4 animate-spin" />}
                            تطبيق
                        </button>
                    </div>
                )}

                {displayedError && (
                    <p className="text-xs font-semibold text-destructive">{displayedError}</p>
                )}
            </div>

            <div className="space-y-2.5 rounded-xl border bg-muted/30 p-4 text-xs">
                <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">المجموع الفرعي</span>
                    <span className="font-semibold">{formatIqd(totals.subtotal)}</span>
                </div>

                {totals.mealDiscountTotal > 0 && (
                    <div className="flex items-center justify-between text-green-700">
                        <span>خصومات الوجبات</span>
                        <span className="font-semibold">- {formatIqd(totals.mealDiscountTotal)}</span>
                    </div>
                )}

                {totals.promoDiscountAmount > 0 && (
                    <div className="flex items-center justify-between text-green-700">
                        <span>خصم الكود</span>
                        <span className="font-semibold">- {formatIqd(totals.promoDiscountAmount)}</span>
                    </div>
                )}

                {delivery && (
                    <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">أجور التوصيل</span>
                        <span className="font-semibold">{formatIqd(totals.deliveryFee)}</span>
                    </div>
                )}

                <div className="flex items-center justify-between border-t pt-3 text-sm font-semibold text-primary">
                    <span>المجموع الكلي</span>
                    <span>{formatIqd(totals.totalPrice)}</span>
                </div>
            </div>
        </div>
    );
}
