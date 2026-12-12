// Keep in sync with iq_menu_backend/app/Enums/RestaurantStatus.php,
// SubscriptionType.php and RestaurantUnavailableReason.php

export const RESTAURANT_STATUSES = ["active", "suspended", "inactive"] as const;
export type RestaurantStatus = (typeof RESTAURANT_STATUSES)[number];

export const RESTAURANT_STATUS_LABELS: Record<RestaurantStatus, { ar: string; en: string; className: string }> = {
    active: { ar: "نشط", en: "Active", className: "bg-green-100 text-green-700" },
    suspended: { ar: "موقوف", en: "Suspended", className: "bg-red-100 text-red-700" },
    inactive: { ar: "غير نشط", en: "Inactive", className: "bg-gray-100 text-gray-600" },
};

export const SUBSCRIPTION_TYPES = ["free", "basic", "pro"] as const;
export type SubscriptionType = (typeof SUBSCRIPTION_TYPES)[number];

export const SUBSCRIPTION_TYPE_LABELS: Record<SubscriptionType, { ar: string; en: string; className: string }> = {
    free: { ar: "مجاني", en: "Free", className: "bg-gray-100 text-gray-700" },
    basic: { ar: "أساسي", en: "Basic", className: "bg-blue-100 text-blue-700" },
    pro: { ar: "احترافي", en: "Pro", className: "bg-purple-100 text-purple-700" },
};

/**
 * Plan capabilities and limits as sent by the backend (Restaurant.plan_features).
 * The limits themselves live only in the backend SubscriptionType enum; `null` means unlimited.
 */
export type PlanFeatures = {
    allows_management: boolean;
    allows_tables: boolean;
    meals_limit: number | null;
    branches_limit: number | null;
};

/**
 * Where the paid subscription stands (`restaurant.subscription` from the API):
 * none (free plan or no end date), active, expiring_soon (7 days or less left), grace (ended, in the
 * free extra days) or expired (now on the free, read-only plan).
 */
export type SubscriptionState = "none" | "active" | "expiring_soon" | "grace" | "expired";

export type RestaurantSubscription = {
    /** The plan paid for. */
    plan: SubscriptionType;
    /** The plan in force now: the free plan once the subscription and its free days have ended. */
    current_plan: SubscriptionType;
    expires_at: string | null;
    grace_ends_at: string | null;
    grace_days: number;
    state: SubscriptionState;
};

/** Current counts of the plan-limited resources (`plan_usage` from the API). */
export type PlanUsage = {
    meals: number;
    branches: number;
};

export type OrderType = "pickup" | "delivery" | "dine_in";

export const ORDER_TYPE_LABELS: Record<OrderType, string> = {
    pickup: "استلام من المطعم",
    delivery: "توصيل",
    dine_in: "داخل المطعم",
};

/**
 * Why a restaurant is not accepting orders. `null` means it is open.
 * Scheduled business hours will add a new reason here later.
 */
export type RestaurantUnavailableReason = "suspended" | "inactive" | "temporarily_closed";

export type RestaurantAvailability = {
    accepts_orders: boolean;
    reason: RestaurantUnavailableReason | null;
};

export const UNAVAILABLE_REASON_MESSAGES: Record<RestaurantUnavailableReason, string> = {
    temporarily_closed: "المطعم مغلق مؤقتاً ولا يستقبل طلبات حالياً. يمكنك تصفح القائمة والطلب لاحقاً.",
    suspended: "هذا المطعم لا يستقبل الطلبات حالياً.",
    inactive: "هذا المطعم لا يستقبل الطلبات حالياً.",
};

export function getUnavailableMessage(reason: RestaurantUnavailableReason | null | undefined): string {
    return reason ? UNAVAILABLE_REASON_MESSAGES[reason] : UNAVAILABLE_REASON_MESSAGES.inactive;
}
