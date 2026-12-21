import type { OrderQuote } from "@/api/orders/orders";
import type { OrderItemPayload } from "@/app/stores/use-order-store";
import { formatIqd } from "@/helpers/meal-discount";

type CheckoutOrderLinesProps = {
    items: OrderItemPayload[];
    /** The backend quote for the chosen order type; null while it loads. */
    quote: OrderQuote | null;
};

/**
 * The cart lines in the checkout summary. Prices come from the backend quote, which applies
 * discounts limited to the chosen order type (e.g. delivery only); the cart's own prices only
 * know the discounts that cover every order type, so they are the fallback while it loads.
 */
export default function CheckoutOrderLines({ items, quote }: CheckoutOrderLinesProps) {
    return (
        <div className="mt-4 space-y-3 text-[15px]">
            {items.map((item, idx) => {
                // Quote lines come back in the order the items were sent.
                const quoteLine = quote?.items[idx];
                const matchesQuote = quoteLine?.mealId === item.mealId && quoteLine.quantity === item.quantity;

                const total = matchesQuote ? quoteLine.totalPrice : (item.price ?? 0) * item.quantity;
                const originalTotal = matchesQuote
                    ? quoteLine.originalTotal
                    : (item.originalPrice ?? item.price ?? 0) * item.quantity;

                return (
                    <div key={item.mealId + idx} className="flex justify-between items-center gap-3">
                        <span>
                            {item.name}{" "}
                            <span className="text-muted-foreground font-semibold">x{item.quantity}</span>
                        </span>
                        <span className="shrink-0 text-left">
                            <span className="font-semibold">{formatIqd(total)}</span>
                            {originalTotal > total && (
                                <span className="block text-xs text-ui-muted line-through">
                                    {formatIqd(originalTotal)}
                                </span>
                            )}
                        </span>
                    </div>
                );
            })}
        </div>
    );
}
