import "server-only";

import { ApiError } from "@/api/server-client";
import { getUnavailableMessage, type RestaurantUnavailableReason } from "@/models/restaurant-account";

export type OrderErrorField =
    | "promo_code"
    | "customer_phone_number"
    | "items"
    | "delivery_area"
    | "delivery_unavailable"
    | "restaurant_unavailable"
    | "general";

export type OrderFailure = {
    success: false;
    message: string;
    field: OrderErrorField;
};

function translatePromoCodeError(message: string): string {
    const minimumMatch = message.match(/at least (\d+)/);

    if (minimumMatch) {
        const minimum = Number(minimumMatch[1]).toLocaleString("en-US");
        return `يجب ألا يقل مجموع الطلب عن ${minimum} د.ع لاستخدام هذا الكود.`;
    }

    if (message.includes("usage limit")) {
        return "تم استنفاد عدد مرات استخدام هذا الكود.";
    }

    if (message.includes("maximum number of times")) {
        return "لقد استخدمت هذا الكود الحد الأقصى من المرات المسموح بها.";
    }

    if (message.includes("not available for this order type")) {
        return "هذا الكود غير متاح لنوع الطلب المختار.";
    }

    return "كود الخصم غير صالح أو منتهي الصلاحية.";
}

/**
 * Converts a failed order/quote API call into an Arabic, field-aware result for the checkout UI.
 */
export function toOrderFailure(error: unknown): OrderFailure {
    // The restaurant is closed (manually) or suspended / inactive on the platform.
    if (error instanceof ApiError && error.status === 409) {
        const data = error.data as { code?: string; reason?: RestaurantUnavailableReason } | null;

        if (data?.code === "restaurant_unavailable") {
            return {
                success: false,
                field: "restaurant_unavailable",
                message: getUnavailableMessage(data.reason),
            };
        }
    }

    if (error instanceof ApiError && error.status === 422) {
        const errors = (error.data as { errors?: Record<string, string[]> } | null)?.errors ?? {};

        if (errors.customer_phone_number && errors.customer_phone_number[0]?.includes("promo code")) {
            return {
                success: false,
                field: "customer_phone_number",
                message: "يتطلب هذا الكود إدخال رقم الهاتف. أدخل رقمك ثم اضغط تطبيق.",
            };
        }

        // The admin switched delivery off for this branch after the page loaded.
        if (errors.order_type?.[0]?.includes("Delivery is not available at this branch")) {
            return {
                success: false,
                field: "delivery_unavailable",
                message: "التوصيل غير متاح في الوقت الحالي في هذا الفرع.",
            };
        }

        if (errors.order_type) {
            return {
                success: false,
                field: "general",
                message: "طريقة الطلب هذه غير متاحة لهذا المطعم. يرجى اختيار طريقة أخرى.",
            };
        }

        if (errors.delivery_area_id || errors.branch_id) {
            const message = errors.delivery_area_id?.[0] ?? "";

            return {
                success: false,
                field: "delivery_area",
                message: message.includes("choose a neighborhood")
                    ? "يرجى اختيار المنطقة (الحي) من القائمة."
                    : message.includes("required")
                        ? "يرجى اختيار منطقة التوصيل."
                        : "التوصيل غير متاح لهذه المنطقة من الفرع المختار. اختر منطقة أخرى أو فرعاً آخر.",
            };
        }

        if (errors.promo_code) {
            return {
                success: false,
                field: "promo_code",
                message: translatePromoCodeError(errors.promo_code[0] ?? ""),
            };
        }

        const itemErrorKey = Object.keys(errors).find((key) => key.startsWith("items"));

        if (itemErrorKey) {
            return {
                success: false,
                field: "items",
                message: "بعض الوجبات في سلتك لم تعد متوفرة. يرجى تحديث السلة والمحاولة مجدداً.",
            };
        }

        if (errors.customer_phone_number) {
            return {
                success: false,
                field: "customer_phone_number",
                message: "يرجى إدخال رقم هاتف صحيح.",
            };
        }

        return {
            success: false,
            field: "general",
            message: "يرجى التحقق من بيانات الطلب والمحاولة مجدداً.",
        };
    }

    return {
        success: false,
        field: "general",
        message: "حدث خطأ أثناء معالجة الطلب. حاول مرة أخرى.",
    };
}
