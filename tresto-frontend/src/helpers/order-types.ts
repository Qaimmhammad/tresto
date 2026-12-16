import { ORDER_TYPE_LABELS, type OrderType } from "@/models/restaurant-account";

/** Every order type, in the same order the backend stores them. */
export const ALL_ORDER_TYPES: OrderType[] = ["pickup", "delivery", "dine_in"];

/**
 * Reads `order_types` from the API. A missing value means "all order types"
 * (discounts and promo codes made before order types existed).
 */
export function toOrderTypes(value: unknown): OrderType[] {
    if (!Array.isArray(value)) {
        return [...ALL_ORDER_TYPES];
    }

    return ALL_ORDER_TYPES.filter((orderType) => value.includes(orderType));
}

export function coversAllOrderTypes(orderTypes: OrderType[] | null | undefined): boolean {
    if (!orderTypes) {
        return true;
    }

    return ALL_ORDER_TYPES.every((orderType) => orderTypes.includes(orderType));
}

/**
 * "توصيل، داخل المطعم" for a limited set, or null when every order type is covered.
 */
export function formatOrderTypes(orderTypes: OrderType[] | null | undefined): string | null {
    if (coversAllOrderTypes(orderTypes)) {
        return null;
    }

    return ALL_ORDER_TYPES.filter((orderType) => orderTypes!.includes(orderType))
        .map((orderType) => ORDER_TYPE_LABELS[orderType])
        .join("، ");
}
