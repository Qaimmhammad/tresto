"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Loader2, Search, ShoppingBag } from "lucide-react";

/* eslint-disable @typescript-eslint/no-explicit-any -- orders arrive as loose API JSON. */

export function getOrderTypeLabel(order: any) {
    switch (order.order_type) {
        case "dine_in":
            return "داخل المطعم";
        case "pickup":
            return "استلام";
        case "delivery":
            return "توصيل";
        default:
            return "غير محدد";
    }
}

export function getOrderStatusLabel(status: string) {
    switch (status) {
        case "pending":
            return "بانتظار القبول";
        case "accepted":
            return "مقبول";
        case "preparing":
            return "قيد التحضير";
        case "ready":
            return "جاهز";
        case "delivering":
            return "في الطريق";
        case "completed":
            return "مكتمل";
        case "rejected":
            return "مرفوض";
        case "cancelled":
            return "ملغي";
        default:
            return "غير معروف";
    }
}

/** Table badge colors: pending in pale orange, progress in green, finished green, refused red. */
export function getOrderStatusClass(status: string) {
    switch (status) {
        case "pending":
            return "bg-ui-pending-bg text-ui-accent";
        case "accepted":
        case "preparing":
        case "ready":
        case "delivering":
            return "bg-ui-progress-bg text-ui-positive";
        case "completed":
            return "bg-ui-available-bg text-ui-positive";
        case "rejected":
        case "cancelled":
            return "bg-ui-context-bg text-ui-accent";
        default:
            return "bg-ui-admin-bg text-ui-muted";
    }
}

export function StatusBadge({ status, className = "" }: { status: string; className?: string }) {
    return (
        <span
            className={`inline-flex h-7 min-w-[96px] items-center justify-center whitespace-nowrap rounded-[14px] px-3 text-xs font-semibold ${getOrderStatusClass(status)} ${className}`}
        >
            {getOrderStatusLabel(status)}
        </span>
    );
}

/** Status groups for the filter above the list. */
const STATUS_FILTERS = [
    { value: "all", label: "الكل", statuses: null },
    { value: "pending", label: "بانتظار القبول", statuses: ["pending"] },
    { value: "active", label: "قيد التنفيذ", statuses: ["accepted", "preparing", "ready", "delivering"] },
    { value: "completed", label: "مكتملة", statuses: ["completed"] },
    { value: "closed", label: "مرفوضة أو ملغاة", statuses: ["rejected", "cancelled"] },
] as const;

type StatusFilter = (typeof STATUS_FILTERS)[number]["value"];

function matchesStatus(order: any, filter: StatusFilter) {
    const statuses = STATUS_FILTERS.find((item) => item.value === filter)?.statuses;
    return !statuses || (statuses as readonly string[]).includes(order.status);
}

/** Order number, customer name or phone; digits match with or without the leading 0 / +964. */
function matchesSearch(order: any, query: string) {
    const term = query.trim().toLowerCase();
    if (!term) return true;

    const number = String(order.order_number ?? order.orderNumber ?? "");
    const digits = term.replace(/\D/g, "");
    const phone = String(order.customer_phone_number ?? "");

    return (
        String(order.customer_name ?? "").toLowerCase().includes(term) ||
        number === term.replace(/^#/, "") ||
        (digits.length >= 4 && phone.replace(/\D/g, "").includes(digits.replace(/^964/, "0")))
    );
}

type OrdersTableProps = {
    orders: any[];
    periods: readonly { value: string; label: string }[];
    selectedPeriod: string;
    onPeriodChange: (period: string) => void;
    loading: boolean;
    error: string | null;
    /** Where an order opens: /dashboard/orders for the owner, /employee-dashboard/orders for staff. */
    orderHrefBase?: string;
    /** Adds a branch column (restaurants with more than one branch). */
    showBranch?: boolean;
};

/**
 * Orders list for administration and employees: period filters (red fill on the active one) above a
 * white table whose columns read from the right: order, customer, service method, status and total.
 */
export default function OrdersTable({
    orders,
    periods,
    selectedPeriod,
    onPeriodChange,
    loading,
    error,
    orderHrefBase = "/employee-dashboard/orders",
    showBranch = false,
}: OrdersTableProps) {
    const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
    const [query, setQuery] = useState("");

    const counts = useMemo(
        () =>
            Object.fromEntries(
                STATUS_FILTERS.map((filter) => [filter.value, orders.filter((order) => matchesStatus(order, filter.value)).length]),
            ) as Record<StatusFilter, number>,
        [orders],
    );

    const visibleOrders = useMemo(
        () => orders.filter((order) => matchesStatus(order, statusFilter) && matchesSearch(order, query)),
        [orders, statusFilter, query],
    );

    const isFiltered = statusFilter !== "all" || query.trim() !== "";

    return (
        <section className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-semibold sm:text-[30px]">الطلبات</h1>
                    <p className="mt-1.5 text-sm text-ui-muted">اختر الفترة لعرض الطلبات الخاصة بها.</p>
                </div>

                <div role="group" aria-label="فترة الطلبات" className="flex flex-wrap gap-2">
                    {periods.map((period) => {
                        const active = period.value === selectedPeriod;
                        return (
                            <button
                                key={period.value}
                                type="button"
                                aria-pressed={active}
                                disabled={loading}
                                onClick={() => onPeriodChange(period.value)}
                                className={`h-[46px] min-w-[120px] rounded-[10px] border px-4 text-[15px] transition disabled:cursor-not-allowed disabled:opacity-60 sm:min-w-[145px] ${
                                    active
                                        ? "border-ui-accent bg-ui-accent font-semibold text-white"
                                        : "border-ui-line bg-white text-ui-ink hover:border-ui-accent/40"
                                }`}
                            >
                                {period.label}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Search and status filter, applied to the orders of the chosen period. */}
            <div className="flex flex-col gap-3 rounded-2xl border border-ui-line bg-white p-4 lg:flex-row lg:items-center">
                <div className="relative lg:w-[300px]">
                    <Search className="pointer-events-none absolute right-3 top-1/2 size-[18px] -translate-y-1/2 text-ui-muted" strokeWidth={1.7} />
                    <input
                        type="search"
                        value={query}
                        onChange={(event) => setQuery(event.target.value)}
                        placeholder="رقم الطلب أو اسم العميل أو هاتفه"
                        aria-label="بحث في الطلبات"
                        className="h-[42px] w-full rounded-[10px] border border-ui-line bg-white pl-3 pr-10 text-sm outline-none transition focus:border-ui-accent focus:ring-2 focus:ring-ui-accent/15"
                    />
                </div>
                <div role="group" aria-label="حالة الطلب" className="flex flex-wrap gap-2">
                    {STATUS_FILTERS.map((filter) => {
                        const active = filter.value === statusFilter;
                        return (
                            <button
                                key={filter.value}
                                type="button"
                                aria-pressed={active}
                                onClick={() => setStatusFilter(filter.value)}
                                className={`inline-flex h-[38px] items-center gap-1.5 rounded-[10px] border px-3 text-sm transition ${
                                    active
                                        ? "border-ui-ink bg-ui-ink font-semibold text-white"
                                        : "border-ui-line bg-white text-ui-ink hover:border-ui-ink/40"
                                }`}
                            >
                                {filter.label}
                                <span className={`rounded-full px-1.5 text-xs ${active ? "bg-white/20" : "bg-ui-admin-bg text-ui-muted"}`}>
                                    {counts[filter.value].toLocaleString("en-US")}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {error && (
                <div role="alert" className="rounded-[10px] border border-red-200 bg-ui-context-bg px-4 py-3 text-sm font-semibold text-ui-accent">
                    {error}
                </div>
            )}

            {loading ? (
                <div className="flex min-h-64 items-center justify-center rounded-2xl border border-ui-line bg-white" role="status">
                    <span className="flex items-center gap-2 text-[15px] text-ui-muted">
                        <Loader2 className="size-5 animate-spin" />
                        جاري تحميل الطلبات...
                    </span>
                </div>
            ) : visibleOrders.length === 0 ? (
                <div className="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-ui-line bg-white px-6 text-center">
                    <ShoppingBag className="size-8 text-ui-accent" strokeWidth={1.7} />
                    <h2 className="mt-4 text-xl font-semibold">لا توجد طلبات</h2>
                    <p className="mt-1 max-w-sm text-sm text-ui-muted">
                        {isFiltered && orders.length > 0
                            ? "لا توجد طلبات تطابق البحث أو الحالة المختارة في هذه الفترة."
                            : "لا توجد أي طلبات في الفترة المحددة."}
                    </p>
                    {isFiltered && orders.length > 0 && (
                        <button
                            type="button"
                            onClick={() => { setQuery(""); setStatusFilter("all"); }}
                            className="mt-4 text-sm font-semibold text-ui-accent hover:underline"
                        >
                            عرض كل طلبات الفترة
                        </button>
                    )}
                </div>
            ) : (
                <div className="overflow-x-auto rounded-2xl border border-ui-line bg-white">
                    <table className="w-full min-w-[760px] text-start text-[15px]">
                        <thead>
                            <tr className="h-[52px] border-b border-ui-line text-sm text-ui-muted">
                                <th scope="col" className="px-6 text-start font-normal">الطلب</th>
                                <th scope="col" className="px-4 text-start font-normal">العميل</th>
                                <th scope="col" className="px-4 text-start font-normal">طريقة الخدمة</th>
                                {showBranch && <th scope="col" className="px-4 text-start font-normal">الفرع</th>}
                                <th scope="col" className="px-4 text-start font-normal">الحالة</th>
                                <th scope="col" className="px-6 text-end font-normal">المجموع</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-ui-line">
                            {visibleOrders.map((order) => {
                                const totalPrice = Number(order.total_price ?? 0);
                                const discountTotal =
                                    Number(order.meal_discount_total ?? 0) + Number(order.promo_discount_amount ?? 0);
                                // Food before discounts, plus the delivery fee (not discounted), so the struck-through
                                // price is comparable with the total.
                                const deliveryFee = Number(order.delivery_fee ?? 0);
                                const originalTotal =
                                    Number(order.subtotal || totalPrice - deliveryFee + discountTotal) + deliveryFee;
                                const itemCount =
                                    order.items?.reduce((total: number, item: any) => total + Number(item.quantity ?? 0), 0) ?? 0;
                                const number = order.order_number ?? order.orderNumber ?? order.id.slice(0, 6);
                                const href = `${orderHrefBase}/${order.id}`;

                                return (
                                    <tr key={order.id} className="relative h-[67px] transition-colors hover:bg-ui-menu-bg">
                                        <td className="px-6">
                                            <Link href={href} className="font-semibold text-ui-ink after:absolute after:inset-0 after:content-[''] hover:text-ui-accent">
                                                طلب <bdi dir="ltr">#{number}</bdi>
                                            </Link>
                                            <span className="block text-xs text-ui-muted">
                                                {order.created_at
                                                    ? new Date(order.created_at).toLocaleString("ar-IQ-u-nu-latn", {
                                                          // Older periods mix days, so show the date too.
                                                          ...(selectedPeriod !== "today" && { day: "numeric", month: "short" }),
                                                          hour: "2-digit",
                                                          minute: "2-digit",
                                                      })
                                                    : "--:--"}
                                                {" · "}
                                                {itemCount.toLocaleString("en-US")} {itemCount === 1 ? "عنصر" : "عناصر"}
                                            </span>
                                        </td>
                                        <td className="px-4">
                                            <span dir="auto">{order.customer_name || "—"}</span>
                                        </td>
                                        <td className="px-4 text-ui-muted">
                                            {getOrderTypeLabel(order)}
                                            {order.table?.table_number !== undefined && ` · طاولة ${order.table.table_number}`}
                                        </td>
                                        {showBranch && (
                                            <td className="px-4 text-ui-muted">
                                                <span dir="auto">{order.branch?.name ?? "—"}</span>
                                            </td>
                                        )}
                                        <td className="px-4">
                                            <StatusBadge status={order.status} />
                                        </td>
                                        <td className="px-6 text-end">
                                            <span className="font-semibold">{totalPrice.toLocaleString("en-US")} د.ع</span>
                                            {discountTotal > 0 && (
                                                <span className="block text-xs text-ui-muted">
                                                    <span className="line-through">{originalTotal.toLocaleString("en-US")}</span>
                                                    {" · "}
                                                    <span className="text-ui-positive">
                                                        {order.promo_code ? `كود ${order.promo_code}` : "خصم"}
                                                    </span>
                                                </span>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </section>
    );
}
