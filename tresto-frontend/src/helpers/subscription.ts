import type { RestaurantSubscription } from "@/models/restaurant-account";

/** "31 كانون الثاني 2027" in Baghdad time, with Western digits like the rest of the dashboard. */
export function formatSubscriptionDate(iso: string | null): string | null {
    if (!iso) return null;

    return new Date(iso).toLocaleDateString("ar-IQ-u-nu-latn", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Asia/Baghdad",
    });
}

/** Whole days left until `iso` (rounded up, never below 0). */
export function daysUntil(iso: string | null, now: number = Date.now()): number | null {
    if (!iso) return null;

    return Math.max(0, Math.ceil((new Date(iso).getTime() - now) / 86_400_000));
}

/** "يوم واحد", "يومان", "3 أيام", "11 يوماً". */
export function formatDays(days: number): string {
    if (days === 1) return "يوم واحد";
    if (days === 2) return "يومان";
    if (days >= 3 && days <= 10) return `${days} أيام`;

    return `${days} يوماً`;
}

/** True when the owner should be warned on every dashboard page. */
export function needsRenewal(subscription: RestaurantSubscription | null | undefined): boolean {
    return subscription?.state === "expiring_soon" || subscription?.state === "grace" || subscription?.state === "expired";
}
