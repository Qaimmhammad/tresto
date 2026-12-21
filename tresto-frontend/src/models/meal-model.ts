import type { OrderType } from "./restaurant-account";


export type MealOption = {
    name: string,
    price: number
}

type Meal = { 
    id: string,
    restaurantId: string, 
    categoryId: string, 
    name: string,
    description: string | null,
    price: number,
    imageUrl: string,
    isAvailable: boolean,
    options: MealOption[],
    discountedPrice?: number,
    activeDiscount?: MealActiveDiscount | null,
    /** Every active discount limited to some order types; undefined on older API responses. */
    orderTypeDiscounts?: MealActiveDiscount[]
}

export type MealActiveDiscount = {
    type: "percentage" | "fixed",
    value: number,
    maxDiscountAmount: number | null,
    /** Undefined means every order type. */
    orderTypes?: OrderType[]
}

export default Meal ;