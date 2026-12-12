import { BUSINESS_TYPE_LABELS, type BusinessType } from "@/models/business-type";
import {
    RESTAURANT_STATUS_LABELS,
    SUBSCRIPTION_TYPE_LABELS,
    type RestaurantAvailability,
    type RestaurantStatus,
    type SubscriptionType,
} from "@/models/restaurant-account";

/** Dates are shown in Iraq time so server and client render the same text. */
const dateFormatter = new Intl.DateTimeFormat("ar-IQ-u-nu-latn", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Baghdad",
});

export function formatDateTime(value: string | null | undefined): string {
    return value ? dateFormatter.format(new Date(value)) : "—";
}

export function formatIqdAmount(value: number | null | undefined): string {
    return `${(value ?? 0).toLocaleString("en-US")} د.ع`;
}

export function formatCount(value: number | null | undefined): string {
    return (value ?? 0).toLocaleString("en-US");
}

export function statusLabel(status: RestaurantStatus) {
    return RESTAURANT_STATUS_LABELS[status] ?? RESTAURANT_STATUS_LABELS.inactive;
}

export function subscriptionLabel(type: SubscriptionType) {
    return SUBSCRIPTION_TYPE_LABELS[type] ?? SUBSCRIPTION_TYPE_LABELS.free;
}

export function businessTypeLabel(type: BusinessType) {
    return BUSINESS_TYPE_LABELS[type] ?? BUSINESS_TYPE_LABELS.restaurant;
}

/** Short operating-state label: platform status first, then the owner's manual switch. */
export function availabilityLabel(availability: RestaurantAvailability): { label: string; className: string } {
    if (availability.accepts_orders) {
        return { label: "يستقبل الطلبات", className: "bg-green-50 text-green-700" };
    }

    if (availability.reason === "temporarily_closed") {
        return { label: "مغلق مؤقتاً", className: "bg-amber-50 text-amber-700" };
    }

    return { label: "لا يستقبل الطلبات", className: "bg-red-50 text-red-700" };
}

export const ROLE_LABELS: Record<string, string> = {
    admin: "مدير المطعم",
    branch_manager: "مدير فرع",
    employee: "موظف",
};

export const ORDER_STATUS_LABELS: Record<string, string> = {
    pending: "قيد الانتظار",
    accepted: "مقبول",
    preparing: "قيد التحضير",
    ready: "جاهز",
    delivering: "قيد التوصيل",
    completed: "مكتمل",
    rejected: "مرفوض",
    cancelled: "ملغي",
};

export const inputClassName =
    "h-11 w-full rounded-lg border border-gray-200 bg-white px-3 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/20";
