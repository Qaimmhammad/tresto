import type { OrderStatus } from "@/api/orders/orders";
import type { TrackedOrderType } from "@/api/orders/order-tracking";

export type StepIcon = "received" | "accepted" | "preparing" | "ready" | "delivering" | "completed";

export type TrackingStep = {
    status: OrderStatus;
    label: string;
    icon: StepIcon;
};

export type StatusMessage = {
    title: string;
    description: string;
};

/** The steps a customer sees for each order type, in order. */
const STEPS: Record<TrackedOrderType, TrackingStep[]> = {
    delivery: [
        { status: "pending", label: "تم استلام الطلب", icon: "received" },
        { status: "accepted", label: "تم قبول الطلب", icon: "accepted" },
        { status: "preparing", label: "قيد التحضير", icon: "preparing" },
        { status: "ready", label: "جاهز للتوصيل", icon: "ready" },
        { status: "delivering", label: "في الطريق إليك", icon: "delivering" },
        { status: "completed", label: "تم التوصيل", icon: "completed" },
    ],
    pickup: [
        { status: "pending", label: "تم استلام الطلب", icon: "received" },
        { status: "accepted", label: "تم قبول الطلب", icon: "accepted" },
        { status: "preparing", label: "قيد التحضير", icon: "preparing" },
        { status: "ready", label: "جاهز للاستلام", icon: "ready" },
        { status: "completed", label: "تم الاستلام", icon: "completed" },
    ],
    dine_in: [
        { status: "pending", label: "تم استلام الطلب", icon: "received" },
        { status: "accepted", label: "تم قبول الطلب", icon: "accepted" },
        { status: "preparing", label: "قيد التحضير", icon: "preparing" },
        { status: "ready", label: "استلم طلبك", icon: "ready" },
        { status: "completed", label: "تم التقديم", icon: "completed" },
    ],
};

const MESSAGES: Record<TrackedOrderType, Partial<Record<OrderStatus, StatusMessage>>> = {
    delivery: {
        pending: { title: "وصلنا طلبك!", description: "بانتظار تأكيد المطعم، لحظات وراح يتم قبول طلبك." },
        accepted: { title: "تم قبول طلبك", description: "المطعم أكّد طلبك وراح يبدأ بتحضيره قريباً." },
        preparing: { title: "طلبك قيد التحضير", description: "المطبخ يحضّر طلبك الآن بكل اهتمام." },
        ready: { title: "طلبك جاهز", description: "طلبك جاهز وبانتظار المندوب لينطلق إليك." },
        delivering: { title: "طلبك في الطريق إليك", description: "المندوب انطلق بطلبك، جهّز نفسك للاستلام." },
        completed: { title: "تم توصيل طلبك", description: "بالعافية! نتمنى أن يعجبك الطعام." },
    },
    pickup: {
        pending: { title: "وصلنا طلبك!", description: "بانتظار تأكيد المطعم، لحظات وراح يتم قبول طلبك." },
        accepted: { title: "تم قبول طلبك", description: "المطعم أكّد طلبك وراح يبدأ بتحضيره قريباً." },
        preparing: { title: "طلبك قيد التحضير", description: "المطبخ يحضّر طلبك الآن، راح نبلغك أول ما يجهز." },
        ready: { title: "طلبك جاهز للاستلام", description: "تفضّل إلى الفرع واستلم طلبك." },
        completed: { title: "تم استلام طلبك", description: "بالعافية! شكراً لاختيارك لنا." },
    },
    dine_in: {
        pending: { title: "وصلنا طلبك!", description: "بانتظار تأكيد المطعم، لحظات وراح يتم قبول طلبك." },
        accepted: { title: "تم قبول طلبك", description: "المطعم أكّد طلبك وراح يبدأ بتحضيره قريباً." },
        preparing: { title: "طلبك قيد التحضير", description: "المطبخ يحضّر طلبك الآن، استرخِ على طاولتك." },
        ready: { title: "طلبك جاهز!", description: "تفضّل واستلم طلبك." },
        completed: { title: "تم تقديم طلبك", description: "بالعافية! نتمنى لك وقتاً ممتعاً." },
    },
};

const TERMINAL_MESSAGES: Partial<Record<OrderStatus, StatusMessage>> = {
    rejected: {
        title: "نعتذر، لم يتم قبول طلبك",
        description: "المطعم غير قادر على تنفيذ طلبك حالياً. يمكنك المحاولة مرة أخرى لاحقاً.",
    },
    cancelled: {
        title: "تم إلغاء الطلب",
        description: "تم إلغاء هذا الطلب. للاستفسار يرجى التواصل مع المطعم.",
    },
};

export const ORDER_TYPE_LABELS: Record<TrackedOrderType, string> = {
    delivery: "توصيل",
    pickup: "استلام من الفرع",
    dine_in: "داخل المطعم",
};

export function getTrackingSteps(orderType: TrackedOrderType): TrackingStep[] {
    return STEPS[orderType] ?? STEPS.pickup;
}

export function isFailedStatus(status: OrderStatus): boolean {
    return status === "rejected" || status === "cancelled";
}

export function isFinalStatus(status: OrderStatus): boolean {
    return status === "completed" || isFailedStatus(status);
}

/**
 * Index of the current step. A status that is not one of this type's steps (e.g. staff skipped
 * "delivering") counts as the furthest step it implies, so earlier steps always show as done.
 */
export function getCurrentStepIndex(orderType: TrackedOrderType, status: OrderStatus): number {
    const steps = getTrackingSteps(orderType);
    const index = steps.findIndex((step) => step.status === status);

    if (index !== -1) {
        return index;
    }

    if (status === "delivering") {
        return steps.findIndex((step) => step.status === "ready");
    }

    return 0;
}

export function getStatusMessage(orderType: TrackedOrderType, status: OrderStatus): StatusMessage {
    return (
        TERMINAL_MESSAGES[status] ??
        MESSAGES[orderType]?.[status] ??
        MESSAGES.pickup.pending!
    );
}
