import type { OrderType } from "./restaurant-account";

export type DiscountType = "percentage" | "fixed";

export type DiscountMeal = {
    id: string,
    name: string,
    price: number
}

type Discount = {
    id: string,
    name: string,
    type: DiscountType,
    value: number,
    maxDiscountAmount: number | null,
    startsAt: string | null,
    endsAt: string | null,
    isActive: boolean,
    orderTypes: OrderType[],
    meals: DiscountMeal[]
}

export default Discount;
