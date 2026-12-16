import type { MealActiveDiscount } from "@/models/meal-model";
import type { OrderType } from "@/models/restaurant-account";
import { ALL_ORDER_TYPES, coversAllOrderTypes, toOrderTypes } from "@/helpers/order-types";

/**
 * Discount as returned by the public menu API (snake_case).
 */
export type ApiMealActiveDiscount = {
    type: "percentage" | "fixed";
    value: number;
    max_discount_amount: number | null;
    /** Missing on older responses: the discount then covers every order type. */
    order_types?: OrderType[];
};

/** How the badge names each order type: "خصم 20% للتوصيل". */
const BADGE_ORDER_TYPE_LABELS: Record<OrderType, string> = {
    pickup: "للاستلام",
    delivery: "للتوصيل",
    dine_in: "داخل المطعم",
};

/**
 * A discount limited to some order types: the menu shows its badge but not a lowered price,
 * because the customer only picks the order type at checkout.
 */
export function isOrderTypeLimitedDiscount(
    discount: MealActiveDiscount | null | undefined
): boolean {
    return Boolean(discount) && !coversAllOrderTypes(discount?.orderTypes);
}

export function toMealActiveDiscount(
    discount: ApiMealActiveDiscount | null | undefined
): MealActiveDiscount | null {
    if (!discount) {
        return null;
    }

    return {
        type: discount.type,
        value: Number(discount.value),
        maxDiscountAmount:
            discount.max_discount_amount === null
                ? null
                : Number(discount.max_discount_amount),
        orderTypes: toOrderTypes(discount.order_types),
    };
}

export function formatIqd(price: number): string {
    return `${price.toLocaleString("en-US")} د.ع`;
}

/**
 * Short badge text such as "خصم 20%" or "خصم 2,000 د.ع".
 */
export function getDiscountBadgeLabel(discount: MealActiveDiscount): string {
    const label = discount.type === "percentage"
        ? `خصم ${discount.value.toLocaleString("en-US")}%`
        : `خصم ${formatIqd(discount.value)}`;

    if (!isOrderTypeLimitedDiscount(discount)) {
        return label;
    }

    const orderTypes = ALL_ORDER_TYPES.filter((orderType) => discount.orderTypes?.includes(orderType))
        .map((orderType) => BADGE_ORDER_TYPE_LABELS[orderType])
        .join(" و");

    return `${label} ${orderTypes}`;
}

/**
 * The meal's effective base price. Display only — the backend always recalculates prices.
 */
export function getEffectiveMealPrice(meal: {
    price: number;
    discountedPrice?: number;
}): number {
    const price = Number(meal.price);

    if (meal.discountedPrice === undefined || meal.discountedPrice === null) {
        return price;
    }

    return Math.min(price, Number(meal.discountedPrice));
}
