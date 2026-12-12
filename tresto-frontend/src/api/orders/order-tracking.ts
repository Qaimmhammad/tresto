import "server-only";

import { BASE_API_URL } from "../../../constants";
import type { OrderStatus } from "./orders";
import type { MealOption } from "@/models/meal-model";

export type TrackedOrderType = "pickup" | "delivery" | "dine_in";

export type OrderStatusChange = {
    status: OrderStatus;
    at: string | null;
};

/** Customer-safe order view returned by GET /order-tracking/{token} (no phone or address). */
export type TrackedOrder = {
    tracking_token: string;
    order_number: number;
    order_type: TrackedOrderType;
    status: OrderStatus;
    customer_name: string;
    description: string | null;
    arrival_minutes: number | null;
    subtotal: number;
    meal_discount_total: number;
    promo_code: string | null;
    promo_discount_amount: number;
    /** Fee charged at order time (0 for pickup / dine-in). */
    delivery_fee: number;
    delivery_area_name: string | null;
    total_price: number;
    created_at: string | null;
    updated_at: string | null;
    restaurant: {
        name: string | null;
        slug: string | null;
        logo_url: string | null;
        primary_color: string | null;
    };
    branch: {
        name: string | null;
        address: string | null;
    };
    table_number: string | null;
    items: {
        meal_name: string;
        quantity: number;
        unit_price: number;
        selected_options: MealOption[] | null;
        total_price: number;
    }[];
    status_changes: OrderStatusChange[];
};

/** Payload of the `order.status-updated` broadcast on the public `order-tracking.{token}` channel. */
export type OrderStatusUpdatedEvent = Pick<TrackedOrder, "status" | "order_type" | "updated_at" | "status_changes">;

/**
 * Loads an order by its secret tracking token. Public: no login cookie is sent.
 * Returns null when the token is unknown.
 */
export async function getTrackedOrder(trackingToken: string): Promise<TrackedOrder | null> {
    const response = await fetch(
        `${BASE_API_URL}/order-tracking/${encodeURIComponent(trackingToken)}`,
        {
            headers: { Accept: "application/json" },
            cache: "no-store",
        }
    );

    if (response.status === 404) {
        return null;
    }

    if (!response.ok) {
        throw new Error(`Could not load order tracking (${response.status}).`);
    }

    const body = (await response.json()) as { data: TrackedOrder };

    return body.data;
}
