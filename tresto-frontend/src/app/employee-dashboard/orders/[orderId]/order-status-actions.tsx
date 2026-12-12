"use client";

import Link from "next/link";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
    Check,
    ChefHat,
    CircleCheck,
    Loader2,
    PackageCheck,
    Truck,
    X,
} from "lucide-react";

import { updateOrderStatusAction } from "./order-actions";
import type { ApiOrder, OrderStatus } from "@/api/orders/orders";

type Props = {
    orderId: string;
    status: OrderStatus;
    orderType: ApiOrder["order_type"];
    /** The orders list this page was opened from. */
    backHref?: string;
};

type StatusAction = {
    status: OrderStatus;
    label: string;
    icon: typeof Check;
    className: string;
};


function getStatusLabel(status: OrderStatus) {
    switch (status) {
        case "pending":
            return "قيد الانتظار";

        case "accepted":
            return "مقبول";

        case "preparing":
            return "قيد التحضير";

        case "ready":
            return "جاهز";

        case "delivering":
            return "خرج للتوصيل";

        case "completed":
            return "مكتمل";

        case "rejected":
            return "مرفوض";

        case "cancelled":
            return "ملغى";

        default:
            return status;
    }
}


/**
 * "Out for delivery" only makes sense for delivery orders; pickup and dine-in go straight
 * from ready to completed (the backend enforces the same rule).
 */
function getActions(status: OrderStatus, orderType: ApiOrder["order_type"]): StatusAction[] {
    const actions = getStatusActions(status);

    return orderType === "delivery"
        ? actions
        : actions.filter((action) => action.status !== "delivering");
}

function getStatusActions(status: OrderStatus): StatusAction[] {
    switch (status) {
        case "pending":
            return [
                {
                    status: "accepted",
                    label: "قبول الطلب",
                    icon: Check,
                    className:
                        "bg-ui-accent text-white hover:bg-[#9a1e14]",
                },
                {
                    status: "rejected",
                    label: "رفض الطلب",
                    icon: X,
                    className:
                        "border border-ui-line bg-white text-ui-ink hover:border-ui-accent/40",
                },
            ];

        case "accepted":
            return [
                {
                    status: "preparing",
                    label: "بدء التحضير",
                    icon: ChefHat,
                    className:
                        "bg-ui-accent text-white hover:bg-[#9a1e14]",
                },
                {
                    status: "cancelled",
                    label: "إلغاء الطلب",
                    icon: X,
                    className:
                        "border border-ui-line bg-white text-ui-ink hover:border-ui-accent/40",
                },
            ];

        case "preparing":
            return [
                {
                    status: "ready",
                    label: "الطلب جاهز",
                    icon: PackageCheck,
                    className:
                        "bg-ui-accent text-white hover:bg-[#9a1e14]",
                },
                {
                    status: "cancelled",
                    label: "إلغاء الطلب",
                    icon: X,
                    className:
                        "border border-ui-line bg-white text-ui-ink hover:border-ui-accent/40",
                },
            ];

        case "ready":
            return [
                {
                    status: "delivering",
                    label: "خرج للتوصيل",
                    icon: Truck,
                    className:
                        "border border-ui-line bg-white text-ui-ink hover:border-ui-accent/40",
                },
                {
                    status: "completed",
                    label: "إتمام الطلب",
                    icon: CircleCheck,
                    className:
                        "bg-ui-accent text-white hover:bg-[#9a1e14]",
                },
                {
                    status: "cancelled",
                    label: "إلغاء الطلب",
                    icon: X,
                    className:
                        "border border-ui-line bg-white text-ui-ink hover:border-ui-accent/40",
                },
            ];

        case "delivering":
            return [
                {
                    status: "completed",
                    label: "تم التسليم",
                    icon: CircleCheck,
                    className:
                        "bg-ui-accent text-white hover:bg-[#9a1e14]",
                },
                {
                    status: "cancelled",
                    label: "إلغاء الطلب",
                    icon: X,
                    className:
                        "border border-ui-line bg-white text-ui-ink hover:border-ui-accent/40",
                },
            ];

        case "completed":
        case "rejected":
        case "cancelled":
            return [];

        default:
            return [];
    }
}

export default function OrderStatusActions({
    orderId,
    status,
    orderType,
    backHref = "/employee-dashboard",
}: Props) {
    const router = useRouter();

    const [currentStatus, setCurrentStatus] =
        useState<OrderStatus>(status);

    const [loadingStatus, setLoadingStatus] =
        useState<OrderStatus | null>(null);

    const [error, setError] = useState<string | null>(
        null
    );

    const actions = getActions(currentStatus, orderType);

    async function handleStatusChange(
        nextStatus: OrderStatus
    ) {
        setLoadingStatus(nextStatus);
        setError(null);

        try {
            const result =
                await updateOrderStatusAction(
                    orderId,
                    nextStatus
                );

            if (!result.success) {
                setError(result.message);
                return;
            }

            setCurrentStatus(
                result.data || nextStatus
            );

            // Re-render the server parts of the page (e.g. the status badge in the header).
            router.refresh();
        } catch (error) {
            console.error(
                "Failed to update order status:",
                error
            );

            setError(
                "تعذر الاتصال بالخادم لتحديث حالة الطلب. تحقق من اتصالك بالإنترنت وحاول مرة أخرى."
            );
        } finally {
            setLoadingStatus(null);
        }
    }

    if (actions.length === 0 && !error) {
        // Finished orders (completed, rejected, cancelled) only offer a way back to the list.
        return (
            <div className="print:hidden">
                <Link
                    href={backHref}
                    className="inline-flex h-[46px] min-w-[220px] items-center justify-center rounded-[10px] bg-ui-accent px-6 text-[15px] font-semibold text-white hover:bg-[#9a1e14]"
                >
                    العودة إلى الطلبات
                </Link>
            </div>
        );
    }

    return (
        <section className="rounded-2xl border border-ui-line bg-white p-6 print:hidden">
            <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-semibold text-ui-ink">
                    إدارة الطلب
                </h2>

                <p className="mt-1 text-sm text-ui-muted">
                    اختر الإجراء المناسب للطلب.
                </p>
              </div>
              <span className="inline-flex h-7 shrink-0 items-center rounded-[14px] bg-ui-context-bg px-3 text-xs font-semibold text-ui-accent">
                  {getStatusLabel(currentStatus)}
              </span>
            </div>

            {error && (
                <div className="mb-4 rounded-[10px] border border-red-200 bg-ui-context-bg p-4 text-sm font-semibold text-ui-accent">
                    {error}
                </div>
            )}

            {actions.length > 0 && (
                <div className="flex flex-wrap gap-3">
                    {actions.map((action) => {
                        const Icon = action.icon;

                        const isLoading =
                            loadingStatus ===
                            action.status;

                        return (
                            <button
                                key={action.status}
                                type="button"
                                onClick={() =>
                                    handleStatusChange(
                                        action.status
                                    )
                                }
                                disabled={
                                    loadingStatus !== null
                                }
                                className={`inline-flex h-[46px] min-w-[160px] items-center justify-center gap-2 rounded-[10px] px-5 text-[15px] font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${action.className}`}
                            >
                                {isLoading ? (
                                    <Loader2 className="h-5 w-5 animate-spin" />
                                ) : (
                                    <Icon className="h-5 w-5" strokeWidth={1.7} />
                                )}

                                {isLoading
                                    ? "جاري التحديث..."
                                    : action.label}
                            </button>
                        );
                    })}
                </div>
            )}
        </section>
    );
}