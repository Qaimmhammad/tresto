import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { MealOption } from "@/models/meal-model";
import {
    type ApiOrder,
    OrderItemPayload as ApiOrderItemPayload,
    CreateOrderPayload,
    CreateDineInOrderPayload,
} from "@/api/orders/orders";
import {
    createOrderAction,
    createDineInOrderAction,
    getOrdersAction,
} from "./create-order-action";

export type OrderItemPayload = ApiOrderItemPayload & {
    name?: string;
    /** Display unit price after the meal's automatic discount (the server recalculates it). */
    price?: number;
    /** Display unit price before the automatic discount, when the meal is discounted. */
    originalPrice?: number;
};

export type { CreateOrderPayload, CreateDineInOrderPayload };

export function optionsEqual(
    first: MealOption[] = [],
    second: MealOption[] = []
) {
    if (first.length !== second.length) {
        return false;
    }

    const normalize = (options: MealOption[]) =>
        options
            .map((option) => ({
                name: option.name,
                price: Number(option.price),
            }))
            .sort((a, b) => {
                const nameCompare = a.name.localeCompare(b.name);
                return nameCompare || a.price - b.price;
            });

    const firstNormalized = normalize(first);
    const secondNormalized = normalize(second);

    return firstNormalized.every(
        (option, index) =>
            option.name === secondNormalized[index].name &&
            option.price === secondNormalized[index].price
    );
}

export interface OrderState {
    cart: OrderItemPayload[];
    orders: ApiOrder[];
    isLoading: boolean;
    error: string | null;
    restaurantId: string | null;

    addItem: (item: OrderItemPayload) => void;
    removeItem: (
        mealId: string,
        selectedOptions?: MealOption[]
    ) => void;
    updateQuantity: (
        mealId: string,
        quantity: number,
        selectedOptions?: MealOption[]
    ) => void;
    clearCart: () => void;
    getCartTotal: () => number;

    fetchOrders: (period?: string | null) => Promise<void>;
    submitOrder: (
        branchId: string | number,
        data: CreateOrderPayload
    ) => Promise<any>;
    submitDineInOrder: (
        tableId: string | number,
        data: CreateDineInOrderPayload
    ) => Promise<any>;
    switchRestaurant: (restaurantId: string) => void;
    /**
     * Re-prices saved cart items from the menu's current prices. The cart keeps the price an item
     * had when it was added, so without this a price or discount change shows a stale total.
     */
    refreshPrices: (prices: Record<string, { price: number; originalPrice: number }>) => void;
}

export const useOrderStore = create<OrderState>()(
    persist(
        (set, get) => ({
            cart: [],
            orders: [],
            isLoading: false,
            error: null,
            restaurantId: null,

            addItem: (newItem) => {
                set((state) => {
                    const existingIndex = state.cart.findIndex(
                        (item) =>
                            item.mealId === newItem.mealId &&
                            optionsEqual(
                                item.selectedOptions,
                                newItem.selectedOptions
                            )
                    );

                    if (existingIndex > -1) {
                        const updatedCart = [...state.cart];
                        const existingItem = updatedCart[existingIndex];

                        updatedCart[existingIndex] = {
                            ...existingItem,
                            quantity:
                                existingItem.quantity +
                                newItem.quantity,
                            price:
                                newItem.price ??
                                existingItem.price,
                            originalPrice:
                                newItem.originalPrice ??
                                existingItem.originalPrice,
                            name:
                                newItem.name ??
                                existingItem.name,
                        };

                        return {
                            cart: updatedCart,
                        };
                    }

                    return {
                        cart: [...state.cart, newItem],
                    };
                });
            },

            removeItem: (
                mealId,
                selectedOptions = []
            ) => {
                set((state) => ({
                    cart: state.cart.filter(
                        (item) =>
                            !(
                                item.mealId === mealId &&
                                optionsEqual(
                                    item.selectedOptions,
                                    selectedOptions
                                )
                            )
                    ),
                }));
            },

            updateQuantity: (
                mealId,
                quantity,
                selectedOptions = []
            ) => {
                set((state) => {
                    if (quantity <= 0) {
                        return {
                            cart: state.cart.filter(
                                (item) =>
                                    !(
                                        item.mealId === mealId &&
                                        optionsEqual(
                                            item.selectedOptions,
                                            selectedOptions
                                        )
                                    )
                            ),
                        };
                    }

                    return {
                        cart: state.cart.map((item) =>
                            item.mealId === mealId &&
                                optionsEqual(
                                    item.selectedOptions,
                                    selectedOptions
                                )
                                ? {
                                    ...item,
                                    quantity,
                                }
                                : item
                        ),
                    };
                });
            },

            clearCart: () => set({ cart: [] }),

            getCartTotal: () => {
                return get().cart.reduce(
                    (total, item) =>
                        total +
                        (item.price || 0) *
                        item.quantity,
                    0
                );
            },

            fetchOrders: async (period = null) => {
                set({
                    isLoading: true,
                    error: null,
                });

                try {
                    const orders =
                        await getOrdersAction(period);

                    set({
                        orders,
                        isLoading: false,
                    });
                } catch (err: any) {
                    set({
                        error:
                            err?.message ||
                            "Failed to fetch orders",
                        isLoading: false,
                    });
                }
            },

            submitOrder: async (
                branchId,
                data
            ) => {
                set({
                    isLoading: true,
                    error: null,
                });

                try {
                    const response =
                        await createOrderAction(
                            branchId,
                            data
                        );

                    set({
                        isLoading: false,
                    });

                    get().clearCart();

                    return response;
                } catch (err: any) {
                    set({
                        error:
                            err?.message ||
                            "Failed to create order",
                        isLoading: false,
                    });

                    throw err;
                }
            },

            submitDineInOrder: async (
                tableId,
                data
            ) => {
                set({
                    isLoading: true,
                    error: null,
                });

                try {
                    const response =
                        await createDineInOrderAction(
                            tableId,
                            data
                        );

                    set({
                        isLoading: false,
                    });

                    get().clearCart();

                    return response;
                } catch (err: any) {
                    set({
                        error:
                            err?.message ||
                            "Failed to create dine-in order",
                        isLoading: false,
                    });

                    throw err;
                }
            },
            refreshPrices: (prices) => {
                const cart = get().cart;
                let changed = false;

                const refreshed = cart.map((item) => {
                    const current = prices[item.mealId];

                    if (!current) {
                        return item;
                    }

                    const optionsTotal = (item.selectedOptions ?? []).reduce(
                        (total, option) => total + Number(option.price),
                        0
                    );
                    const price = current.price + optionsTotal;
                    const originalPrice = current.price < current.originalPrice
                        ? current.originalPrice + optionsTotal
                        : undefined;

                    if (item.price === price && item.originalPrice === originalPrice) {
                        return item;
                    }

                    changed = true;

                    return { ...item, price, originalPrice };
                });

                if (changed) {
                    set({ cart: refreshed });
                }
            },

            switchRestaurant: (restaurantId: string | null) => {
                const currentRestaurantId = get().restaurantId;

                if (currentRestaurantId === restaurantId) {
                    return;
                }

                set({
                    restaurantId,
                    cart: [],
                });
            },

        }),
        {
            name: "tresto-order-storage",
            storage: createJSONStorage(
                () => localStorage
            ),
            partialize: (state) => ({
                cart: state.cart,
                restaurantId: state.restaurantId,

            }),
        }
    )
);