import Link from "next/link";
import { AdminPage } from "@/components/admin/admin-page";
import {
    ArrowRight,
    Clock,
    MapPin,
    Phone,
    ShoppingBag,
    User,
    Utensils,
} from "lucide-react";

import { getOrderAction } from "./order-actions";
import { formatArrivalTime } from "@/helpers/arrival-time";
import OrderStatusActions from "./order-status-actions";
import PrintOrderButton from "./print-order-button";

type Props = {
    orderId: string;
    /** The orders list to go back to: /dashboard/orders for the owner, /employee-dashboard for staff. */
    backHref: string;
};

function getStatusLabel(status?: string) {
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

function getStatusClass(status?: string) {
    switch (status) {
        case "pending":
            return "border-amber-200 bg-amber-50 text-amber-700";

        case "accepted":
        case "preparing":
        case "delivering":
            return "border-ui-line bg-ui-cream text-ui-accent";

        case "ready":
        case "completed":
            return "border-emerald-200 bg-emerald-50 text-emerald-700";

        case "rejected":
        case "cancelled":
            return "border-red-200 bg-ui-context-bg text-ui-accent";

        default:
            return "border-gray-200 bg-gray-50 text-gray-700";
    }
}

function getOrderType(type?: string) {
    switch (type) {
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

/**
 * One order: items, customer, totals and the status buttons. Shared by the owner dashboard
 * (/dashboard/orders/[orderId]) and the staff dashboard (/employee-dashboard/orders/[orderId]).
 */
export default async function OrderDetails({ orderId, backHref }: Props) {
    const order = await getOrderAction(orderId);

    if (!order) {
        return (
            <AdminPage>
                <div>
                    <div className="mx-auto max-w-[650px] rounded-3xl border border-ui-line bg-white p-10 text-center">
                        <h1 className="text-2xl font-semibold sm:text-[31px]">
                            الطلب غير موجود
                        </h1>

                        <Link
                            href={backHref}
                            className="mt-8 inline-flex h-[46px] w-full max-w-[390px] items-center justify-center rounded-[10px] bg-ui-accent text-[15px] font-semibold text-white"
                        >
                            العودة إلى الطلبات
                        </Link>
                    </div>
                </div>
            </AdminPage>
        );
    }

    const orderNumber =
        order.order_number ??
        order.id.slice(0, 6);

    const customerName =
        order.customer_name;

    const customerPhone =
        order.customer_phone_number;

    const orderType =
        order.order_type;

    const totalPrice = Number(
        order.total_price ??
        0
    );

    const mealDiscountTotal = Number(
        order.meal_discount_total ??
        0
    );

    const promoDiscountAmount = Number(
        order.promo_discount_amount ??
        0
    );

    const promoCode: string | null =
        order.promo_code ??
        null;

    const deliveryFee = Number(
        order.delivery_fee ??
        0
    );

    const hasDiscount =
        mealDiscountTotal > 0 ||
        promoDiscountAmount > 0;

    const subtotal = Number(
        order.subtotal ||
        totalPrice - deliveryFee + mealDiscountTotal + promoDiscountAmount
    );

    const tableNumber =
        order.table?.table_number;

    const hasDescription =
        Boolean(order.description?.trim());

    return (
        <AdminPage>
            <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
                <Link
                    href={backHref}
                    className="inline-flex h-[38px] items-center gap-2 rounded-[10px] border border-ui-line bg-white px-3 text-sm font-semibold text-ui-ink transition hover:border-ui-accent/40"
                >
                    <ArrowRight className="h-4 w-4" strokeWidth={1.7} />
                    العودة إلى الطلبات
                </Link>
                <PrintOrderButton />
            </div>

            {/* Order ID and date on the right, status on the left. */}
            <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-semibold sm:text-[30px]">
                        طلب <bdi dir="ltr">#{orderNumber}</bdi>
                    </h1>
                    {order.created_at && (
                        <p className="mt-1.5 flex items-center gap-1.5 text-sm text-ui-muted">
                            <Clock className="h-4 w-4" strokeWidth={1.7} />
                            {new Date(order.created_at).toLocaleString("ar-IQ-u-nu-latn", { dateStyle: "medium", timeStyle: "short" })}
                        </p>
                    )}
                </div>
                <span className="inline-flex h-7 items-center rounded-[14px] bg-ui-context-bg px-4 text-xs font-semibold text-ui-accent">
                    {getStatusLabel(order.status)}
                </span>
            </div>

            {/* Service method, branch and total. */}
            <div className="grid gap-4 rounded-2xl border border-ui-line bg-white px-6 py-5 sm:min-h-[88px] sm:grid-cols-3 sm:items-center">
                <div>
                    <p className="text-xs text-ui-muted">طريقة الخدمة</p>
                    <p className="mt-1 text-[15px] font-semibold">
                        {getOrderType(orderType)}
                        {tableNumber !== undefined && ` · طاولة ${tableNumber}`}
                    </p>
                </div>
                <div>
                    <p className="text-xs text-ui-muted">الفرع</p>
                    <p className="mt-1 text-[15px] font-semibold">{order.branch?.name ?? "—"}</p>
                </div>
                <div className="sm:text-end">
                    <p className="text-xs text-ui-muted">الإجمالي</p>
                    <p className="mt-1 text-xl font-semibold text-ui-accent">
                        {totalPrice.toLocaleString("en-US")} د.ع
                        {hasDiscount && (
                            <span className="mr-2 text-sm font-normal text-ui-muted line-through">
                                {subtotal.toLocaleString("en-US")}
                            </span>
                        )}
                    </p>
                </div>
            </div>

            {/* Items on the right, customer details on the left; items stack first on narrow screens. */}
            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,733fr)_minmax(0,370fr)]">
                {/* Items */}
                <section className="rounded-2xl border border-ui-line bg-white p-6">
                    <div className="mb-5 flex items-center gap-2">
                        <ShoppingBag className="h-6 w-6 text-ui-accent" strokeWidth={1.7} />

                        <h2 className="text-xl font-semibold text-black">
                            تفاصيل الطلب
                        </h2>
                    </div>

                    <div className="divide-y divide-ui-line">
                        {order.items?.map((item: any) => {
                            const mealName =
                                item.meal_name ??
                                item.mealName ??
                                "وجبة";

                            const unitPrice = Number(
                                item.unit_price ??
                                item.unitPrice ??
                                0
                            );

                            const itemTotal = Number(
                                item.total_price ??
                                item.totalPrice ??
                                unitPrice *
                                item.quantity
                            );

                            const options =
                                item.selected_options ??
                                item.selectedOptions ??
                                [];

                            const itemDiscountAmount = Number(
                                item.discount_amount ??
                                item.discountAmount ??
                                0
                            );

                            const originalUnitPrice = Number(
                                item.original_unit_price ??
                                item.originalUnitPrice ??
                                unitPrice
                            );

                            const isItemDiscounted =
                                itemDiscountAmount > 0 &&
                                originalUnitPrice > unitPrice;

                            return (
                                <div
                                    key={item.id}
                                    className="py-5 first:pt-0 last:pb-0"
                                >
                                    <div className="flex items-start justify-between gap-4">
                                        <div className="min-w-0 flex-1">
                                            {/* Meal */}
                                            <div className="flex items-center gap-3">
                                                <span className="flex h-9 min-w-9 items-center justify-center rounded-[10px] bg-ui-active-bg px-2 text-[15px] font-semibold text-ui-accent">
                                                    {item.quantity}
                                                </span>

                                                <h3 className="text-lg font-semibold text-ui-ink">
                                                    {mealName}
                                                </h3>
                                            </div>

                                            {/* Selected options (nothing is shown when there are none) */}
                                            {options.length > 0 && (
                                                <div className="mt-4 mr-12">
                                                    <div className="mb-2 text-[15px] text-ui-ink">
                                                        الخيارات المحددة
                                                    </div>

                                                    <div className="space-y-2 rounded-[10px] border border-ui-line bg-ui-menu-bg p-3">
                                                        {options.map(
                                                            (
                                                                option: any,
                                                                index: number
                                                            ) => (
                                                                <div
                                                                    key={`${option.name}-${index}`}
                                                                    className="flex items-center justify-between gap-4 rounded-[8px] bg-white px-3 py-2.5"
                                                                >
                                                                    <span className="text-[15px] text-ui-ink">
                                                                        + {option.name}
                                                                    </span>

                                                                    <span className="text-base font-semibold text-ui-accent">
                                                                        {Number(option.price).toLocaleString("en-US")} د.ع
                                                                    </span>
                                                                </div>
                                                            )
                                                        )}
                                                    </div>
                                                </div>
                                            )}
                                        </div>

                                        {/* Item price */}
                                        <div className="shrink-0 text-end">
                                            <div className="text-lg font-semibold text-ui-ink">
                                                {itemTotal.toLocaleString(
                                                    "en-US"
                                                )}{" "}
                                                <span className="text-sm text-ui-muted">
                                                    د.ع
                                                </span>
                                            </div>

                                            <div className="mt-1 text-sm text-ui-muted">
                                                {isItemDiscounted && (
                                                    <span className="ml-1.5 text-gray-400 line-through">
                                                        {originalUnitPrice.toLocaleString(
                                                            "en-US"
                                                        )}
                                                    </span>
                                                )}
                                                {unitPrice.toLocaleString(
                                                    "en-US"
                                                )}{" "}
                                                ×{" "}
                                                {item.quantity}
                                            </div>

                                            {isItemDiscounted && (
                                                <div className="mt-1.5 inline-block inline-flex h-7 items-center rounded-[14px] bg-ui-progress-bg px-3 text-xs font-semibold text-ui-positive">
                                                    خصم{" "}
                                                    {itemDiscountAmount.toLocaleString(
                                                        "en-US"
                                                    )}{" "}
                                                    د.ع
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Total */}
                    <div className="mt-5 space-y-3 border-t border-ui-line pt-5">
                        {hasDiscount && (
                            <>
                                <div className="flex items-center justify-between text-[15px] text-ui-muted">
                                    <span>المجموع قبل الخصم</span>
                                    <span>
                                        {subtotal.toLocaleString(
                                            "en-US"
                                        )}{" "}
                                        د.ع
                                    </span>
                                </div>

                                {mealDiscountTotal > 0 && (
                                    <div className="flex items-center justify-between text-[15px] text-ui-positive">
                                        <span>خصومات الوجبات</span>
                                        <span>
                                            -{" "}
                                            {mealDiscountTotal.toLocaleString(
                                                "en-US"
                                            )}{" "}
                                            د.ع
                                        </span>
                                    </div>
                                )}

                                {promoDiscountAmount > 0 && (
                                    <div className="flex items-center justify-between text-[15px] text-ui-positive">
                                        <span>
                                            كود الخصم
                                            {promoCode && (
                                                <span
                                                    dir="ltr"
                                                    className="mr-2 rounded-md border border-green-200 bg-green-50 px-2 py-0.5 font-mono text-sm tracking-wider"
                                                >
                                                    {promoCode}
                                                </span>
                                            )}
                                        </span>
                                        <span>
                                            -{" "}
                                            {promoDiscountAmount.toLocaleString(
                                                "en-US"
                                            )}{" "}
                                            د.ع
                                        </span>
                                    </div>
                                )}
                            </>
                        )}

                        {deliveryFee > 0 && (
                            <div className="flex items-center justify-between text-[15px] text-ui-muted">
                                <span>أجور التوصيل</span>
                                <span>
                                    {deliveryFee.toLocaleString(
                                        "en-US"
                                    )}{" "}
                                    د.ع
                                </span>
                            </div>
                        )}

                        <div className="flex items-center justify-between">
                            <span className="text-lg font-semibold text-ui-ink">
                                الإجمالي
                            </span>

                            <span className="text-2xl font-semibold text-ui-accent">
                                {totalPrice.toLocaleString(
                                    "en-US"
                                )}{" "}
                                <span className="text-[15px] text-ui-ink">
                                    د.ع
                                </span>
                            </span>
                        </div>
                    </div>
                </section>
                {/* Customer */}
                <section className="rounded-2xl border border-ui-line bg-white p-6">
                    <h2 className="mb-5 text-xl font-semibold text-black">
                        معلومات العميل
                    </h2>

                    <div className="grid gap-5">
                        {customerName && (
                            <div className="flex items-center gap-3">
                                <div className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-ui-cream">
                                    <User className="h-5 w-5 text-ui-accent" strokeWidth={1.7} />
                                </div>

                                <div>
                                    <div className="text-sm text-ui-muted">
                                        الاسم
                                    </div>

                                    <div className="text-[15px] font-semibold text-ui-ink">
                                        {customerName}
                                    </div>
                                </div>
                            </div>
                        )}

                        {customerPhone && (
                            <div className="flex items-center gap-3">
                                <div className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-ui-cream">
                                    <Phone className="h-5 w-5 text-ui-accent" strokeWidth={1.7} />
                                </div>

                                <div>
                                    <div className="text-sm text-ui-muted">
                                        رقم الهاتف
                                    </div>

                                    <a
                                        href={`tel:${customerPhone}`}
                                        className="text-[15px] font-semibold text-ui-ink underline-offset-4 hover:text-ui-accent hover:underline"
                                    >
                                        <bdi dir="ltr">{customerPhone}</bdi>
                                    </a>
                                </div>
                            </div>
                        )}

                        {order.arrival_minutes != null && (
                            <div className="flex items-center gap-3">
                                <div className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-ui-cream">
                                    <Clock className="h-5 w-5 text-ui-accent" strokeWidth={1.7} />
                                </div>

                                <div>
                                    <div className="text-sm text-ui-muted">
                                        وقت وصول العميل
                                    </div>

                                    <div className="text-[15px] font-semibold text-ui-ink">
                                        {formatArrivalTime(order.arrival_minutes)}
                                    </div>
                                </div>
                            </div>
                        )}

                        {order.delivery_area_name && (
                            <div className="flex items-center gap-3 ">
                                <div className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-ui-cream">
                                    <MapPin className="h-5 w-5 text-ui-accent" strokeWidth={1.7} />
                                </div>

                                <div>
                                    <div className="text-sm text-ui-muted">
                                        منطقة التوصيل
                                    </div>

                                    <div className="text-[15px] font-semibold text-ui-ink">
                                        {order.delivery_area_name}
                                    </div>
                                </div>
                            </div>
                        )}

                        {order.address && (
                            <div className="flex items-center gap-3 ">
                                <div className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-ui-cream">
                                    <MapPin className="h-5 w-5 text-ui-accent" strokeWidth={1.7} />
                                </div>

                                <div>
                                    <div className="text-sm text-ui-muted">
                                        العنوان
                                    </div>

                                    <div className="text-[15px] font-semibold text-ui-ink">
                                        {order.address}
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Description */}
                    <div className="mt-6 border-t border-ui-line pt-5">
                        <div className="flex items-center justify-between gap-3">
                            <h3 className="text-lg font-semibold text-black">
                                ملاحظات الطلب
                            </h3>

                            <span
                                className={`inline-flex h-7 items-center rounded-[14px] px-3 text-xs font-semibold ${hasDescription
                                        ? "bg-ui-progress-bg text-ui-positive"
                                        : "bg-ui-admin-bg text-ui-muted"
                                    }`}
                            >
                                {hasDescription
                                    ? "يوجد ملاحظات"
                                    : "لا توجد ملاحظات"}
                            </span>
                        </div>

                        {hasDescription ? (
                            <p className="mt-4 rounded-lg bg-white p-4 text-base font-semibold leading-7 text-black">
                                {order.description}
                            </p>
                        ) : (
                            <p className="mt-4 text-base font-semibold text-gray-600">
                                لم يضف العميل أي ملاحظات لهذا الطلب.
                            </p>
                        )}
                    </div>
                </section>
            </div>

            <OrderStatusActions
                orderId={order.id}
                status={order.status}
                orderType={order.order_type}
                backHref={backHref}
            />
        </AdminPage>
    );
}
