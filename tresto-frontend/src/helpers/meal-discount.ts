import type { MealActiveDiscount } from "@/models/meal-model";

/**
 * Discount as returned by the public menu API (snake_case).
 */
export type ApiMealActiveDiscount = {
    type: "percentage" | "fixed";
    value: number;
    max_discount_amount: number | null;
};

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
    };
}

export function formatIqd(price: number): string {
    return `${price.toLocaleString("ar-IQ")} د.ع`;
}

/**
 * Short badge text such as "خصم 20%" or "خصم 2,000 د.ع".
 */
export function getDiscountBadgeLabel(discount: MealActiveDiscount): string {
    return discount.type === "percentage"
        ? `خصم ${discount.value.toLocaleString("ar-IQ")}%`
        : `خصم ${formatIqd(discount.value)}`;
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
