import "server-only";

import platformFetch from "./platform-fetch";
import type { BusinessType } from "@/models/business-type";
import type {
    OrderType,
    PlanFeatures,
    PlanUsage,
    RestaurantAvailability,
    RestaurantStatus,
    RestaurantSubscription,
    SubscriptionType,
} from "@/models/restaurant-account";

/* ------------------------------------------------------------------ */
/* Types (raw API shapes)                                              */
/* ------------------------------------------------------------------ */

export type PlatformAdminUser = {
    id: string;
    name: string;
    user_name: string;
    role: "platform_admin";
};

export type PlatformRestaurant = {
    id: string;
    name: string;
    slug: string;
    status: RestaurantStatus;
    subscription_type: SubscriptionType;
    /** End of the paid period; null means it does not expire. */
    subscription_expires_at: string | null;
    subscription?: RestaurantSubscription;
    business_type: BusinessType;
    is_manually_closed: boolean;
    manually_closed_at: string | null;
    availability: RestaurantAvailability;
    allowed_order_types: OrderType[];
    plan_features: PlanFeatures;
    created_at: string;
    updated_at: string;
};

export type PlatformRestaurantListItem = PlatformRestaurant & {
    branches_count: number;
    meals_count: number;
    staff_count: number;
    orders_count: number;
    revenue: number;
    last_order_at: string | null;
    settings: { logo_url: string | null; title: string | null; primary_color: string | null } | null;
    admins: { id: string; name: string; user_name: string }[];
};

export type Paginated<T> = {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
};

export type RestaurantListFilters = {
    search?: string;
    status?: RestaurantStatus | "";
    subscription_type?: SubscriptionType | "";
    business_type?: BusinessType | "";
    sort?: "created_at" | "name" | "orders_count" | "revenue" | "last_order_at";
    direction?: "asc" | "desc";
    page?: number;
};

export type PlatformStats = {
    restaurants_count: number;
    restaurants_by_status: Partial<Record<RestaurantStatus, number>>;
    restaurants_by_subscription_type: Partial<Record<SubscriptionType, number>>;
    restaurants_by_business_type: Partial<Record<BusinessType, number>>;
    temporarily_closed_count: number;
    new_restaurants_last_30_days: number;
    staff_count: number;
    orders_count: number;
    orders_today: number;
    orders_last_30_days: number;
    revenue_total: number;
    revenue_last_30_days: number;
};

export type PlatformRestaurantDetails = {
    plan_usage: PlanUsage;
    restaurant: PlatformRestaurant & {
        categories_count: number;
        meals_count: number;
        discounts_count: number;
        promo_codes_count: number;
        settings: {
            logo_url: string | null;
            hero_image_url: string | null;
            title: string | null;
            subtitle: string | null;
            primary_color: string | null;
            secondary_color: string | null;
        } | null;
        branches: {
            id: string;
            name: string;
            address: string | null;
            status: string;
            tables_count: number;
            orders_count: number;
        }[];
        users: {
            id: string;
            name: string;
            user_name: string;
            role: "admin" | "branch_manager" | "employee";
            created_at: string;
            branch: { id: string; name: string } | null;
        }[];
    };
    stats: {
        orders_count: number;
        orders_today: number;
        orders_last_30_days: number;
        orders_by_status: Record<string, number>;
        revenue_total: number;
        revenue_last_30_days: number;
        average_order_value: number;
        last_order_at: string | null;
        tables_count: number;
        active_discounts_count: number;
        active_promo_codes_count: number;
    };
};

export type CreatePlatformRestaurantPayload = {
    restaurant: {
        name: string;
        business_type: BusinessType;
        subscription_type: SubscriptionType;
        status: RestaurantStatus;
    };
    admin: {
        name: string;
        user_name: string;
        password?: string | null;
    };
    settings?: {
        title?: string | null;
        subtitle?: string | null;
        primary_color?: string | null;
    };
};

export type UpdatePlatformRestaurantPayload = {
    name?: string;
    business_type?: BusinessType;
};

/* ------------------------------------------------------------------ */
/* Requests                                                            */
/* ------------------------------------------------------------------ */

export function platformLogin(userName: string, password: string) {
    return platformFetch<{ token: string; expires_at: string; user: PlatformAdminUser }>("/login", {
        method: "POST",
        body: JSON.stringify({ user_name: userName, password }),
    });
}

export function getPlatformMe() {
    return platformFetch<{ user: PlatformAdminUser }>("/me");
}

export function platformLogout() {
    return platformFetch<{ message: string }>("/logout", { method: "POST" });
}

export async function getPlatformStats() {
    return (await platformFetch<{ data: PlatformStats }>("/stats")).data;
}

export function getPlatformRestaurants(filters: RestaurantListFilters) {
    const params = new URLSearchParams();

    for (const [key, value] of Object.entries(filters)) {
        if (value !== undefined && value !== null && value !== "") {
            params.set(key, String(value));
        }
    }

    const query = params.toString();

    return platformFetch<Paginated<PlatformRestaurantListItem>>(`/restaurants${query ? `?${query}` : ""}`);
}

export async function getPlatformRestaurant(id: string) {
    return (await platformFetch<{ data: PlatformRestaurantDetails }>(`/restaurants/${encodeURIComponent(id)}`)).data;
}

export async function createPlatformRestaurant(payload: CreatePlatformRestaurantPayload) {
    return (
        await platformFetch<{
            data: { restaurant: PlatformRestaurant; admin: { user_name: string }; generated_password: string | null };
        }>("/restaurants", { method: "POST", body: JSON.stringify(payload) })
    ).data;
}

export async function updatePlatformRestaurant(id: string, payload: UpdatePlatformRestaurantPayload) {
    return (
        await platformFetch<{ data: PlatformRestaurant }>(`/restaurants/${encodeURIComponent(id)}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
        })
    ).data;
}

export async function updatePlatformRestaurantStatus(id: string, status: RestaurantStatus) {
    return (
        await platformFetch<{ data: PlatformRestaurant }>(`/restaurants/${encodeURIComponent(id)}/status`, {
            method: "PATCH",
            body: JSON.stringify({ status }),
        })
    ).data;
}

/**
 * Dedicated, logged endpoint: only the plan changes (never the status or open/close state).
 */
export async function updatePlatformRestaurantSubscription(
    id: string,
    subscriptionType: SubscriptionType,
    /** "YYYY-MM-DD" (the plan lasts to the end of that day in Baghdad) or null for no end date. */
    expiresOn: string | null
) {
    return (
        await platformFetch<{ data: { restaurant: PlatformRestaurant; plan_usage: PlanUsage } }>(
            `/restaurants/${encodeURIComponent(id)}/subscription`,
            {
                method: "PATCH",
                body: JSON.stringify({ subscription_type: subscriptionType, subscription_expires_at: expiresOn }),
            }
        )
    ).data;
}

export async function resetPlatformRestaurantAdminPassword(id: string, userId?: string) {
    return (
        await platformFetch<{ data: { user_name: string; password: string } }>(
            `/restaurants/${encodeURIComponent(id)}/admin-password`,
            { method: "POST", body: JSON.stringify(userId ? { user_id: userId } : {}) }
        )
    ).data;
}

export function deletePlatformRestaurant(id: string, confirmSlug: string) {
    return platformFetch<{ message: string }>(`/restaurants/${encodeURIComponent(id)}`, {
        method: "DELETE",
        body: JSON.stringify({ confirm_slug: confirmSlug }),
    });
}
