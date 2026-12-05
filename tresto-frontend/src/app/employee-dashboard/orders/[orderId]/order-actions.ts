"use server";

import {
    getOrder,
    updateOrderStatus,
    type OrderStatus,
} from "@/api/orders/orders";
import { ApiError } from "@/api/server-client";
import { apiErrorMessage } from "@/helpers/api-error-message";
import type { ActionResult } from "@/helpers/action-result";

export async function getOrderAction(
    orderId: string
) {
    return getOrder(orderId);
}

export async function updateOrderStatusAction(
    orderId: string,
    status: OrderStatus
): Promise<ActionResult<OrderStatus | null>> {
    try {
        const order = await updateOrderStatus(orderId, status);
        return { success: true, data: (order?.status as OrderStatus | undefined) ?? null };
    } catch (error) {
        console.error("Failed to update order status:", error);

        const apiMessage = error instanceof ApiError
            ? (error.data as { message?: unknown } | null)?.message
            : null;

        // Usually another device changed the order first.
        if (typeof apiMessage === "string" && apiMessage.startsWith("Cannot change order status")) {
            return {
                success: false,
                message: "لا يمكن نقل الطلب لهذه الحالة لأن حالته تغيّرت. حدّث الصفحة لرؤية حالته الحالية.",
            };
        }

        return {
            success: false,
            message: apiErrorMessage(error, {
                notFound: "هذا الطلب غير موجود أو لا تملك صلاحية الوصول إليه.",
                messages: {
                    "Only delivery orders can be marked as out for delivery.":
                        "فقط طلبات التوصيل يمكن تحويلها إلى \"خرج للتوصيل\".",
                    "You do not have access to this order.":
                        "لا تملك صلاحية تعديل هذا الطلب.",
                },
            }),
        };
    }
}
