"use server";

import { quoteOrder, type OrderQuote, type QuoteOrderPayload } from "@/api/orders/orders";
import { toOrderFailure, type OrderFailure } from "@/helpers/order-errors";

export type QuoteOrderResult =
    | { success: true; quote: OrderQuote }
    | OrderFailure;

export async function quoteOrderAction(
    restaurantId: string,
    data: QuoteOrderPayload
): Promise<QuoteOrderResult> {
    try {
        return { success: true, quote: await quoteOrder(restaurantId, data) };
    } catch (error) {
        return toOrderFailure(error);
    }
}
