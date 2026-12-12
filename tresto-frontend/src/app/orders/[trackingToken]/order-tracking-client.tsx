"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
    ArrowRight,
    Bike,
    Check,
    ChefHat,
    CircleCheckBig,
    Clock,
    ClipboardCheck,
    HandPlatter,
    MapPin,
    PackageCheck,
    ReceiptText,
    ShoppingBag,
    Store,
    UtensilsCrossed,
    XCircle,
} from "lucide-react";
import { echo } from "@/helpers/echo";
import { formatIqd } from "@/helpers/meal-discount";
import { formatArrivalTime } from "@/helpers/arrival-time";
import type { OrderStatusUpdatedEvent, TrackedOrder } from "@/api/orders/order-tracking";
import { refreshTrackedOrderAction } from "./actions";
import {
    ORDER_TYPE_LABELS,
    getCurrentStepIndex,
    getStatusMessage,
    getTrackingSteps,
    isFailedStatus,
    isFinalStatus,
    type StepIcon,
} from "./order-status-steps";

type ConnectionState = "connecting" | "live" | "offline";

/** How often to re-check the order when the live connection is down. */
const FALLBACK_POLL_MS = 20_000;

const STEP_ICONS: Record<StepIcon, typeof Check> = {
    received: ClipboardCheck,
    accepted: Check,
    preparing: ChefHat,
    ready: PackageCheck,
    delivering: Bike,
    completed: CircleCheckBig,
};

const ORDER_TYPE_ICONS = {
    delivery: Bike,
    pickup: ShoppingBag,
    dine_in: UtensilsCrossed,
} as const;

const subscribeToNothing = () => () => {};

/** True only in the browser, so times are formatted in the customer's own time zone without a hydration mismatch. */
function useIsClient(): boolean {
    return useSyncExternalStore(subscribeToNothing, () => true, () => false);
}

function formatTime(iso: string | null): string {
    if (!iso) {
        return "";
    }

    return new Intl.DateTimeFormat("ar-IQ-u-nu-latn", { hour: "numeric", minute: "2-digit" }).format(new Date(iso));
}

/** Keep whichever version has seen more status changes, so a slow refresh never rolls the page back. */
function newerOf(current: TrackedOrder, incoming: Partial<TrackedOrder> & OrderStatusUpdatedEvent): TrackedOrder {
    if ((incoming.status_changes?.length ?? 0) < current.status_changes.length) {
        return current;
    }

    return { ...current, ...incoming };
}

function useLiveOrder(initialOrder: TrackedOrder) {
    const [order, setOrder] = useState(initialOrder);
    const [connection, setConnection] = useState<ConnectionState>("connecting");
    const trackingToken = initialOrder.tracking_token;
    const isFinal = isFinalStatus(order.status);

    const refresh = useCallback(async () => {
        const latest = await refreshTrackedOrderAction(trackingToken);

        if (latest) {
            setOrder((current) => newerOf(current, latest));
        }
    }, [trackingToken]);

    // Live updates: public channel named after the secret token (see OrderStatusUpdated on the backend).
    useEffect(() => {
        if (!echo) {
            return;
        }

        const channelName = `order-tracking.${trackingToken}`;
        const channel = echo.channel(channelName);

        channel.listen(".order.status-updated", (event: OrderStatusUpdatedEvent) => {
            if (event?.status) {
                setOrder((current) => newerOf(current, event));
            }
        });

        // Catch any change that happened between the server render and the subscription.
        channel.subscribed(() => {
            void refresh();
        });

        return () => {
            echo?.leave(channelName);
        };
    }, [trackingToken, refresh]);

    // Connection indicator.
    useEffect(() => {
        const pusher = (echo?.connector as { pusher?: { connection: PusherConnection } } | undefined)?.pusher;

        if (!pusher) {
            return;
        }

        const apply = (state: string) => {
            setConnection(state === "connected" ? "live" : state === "connecting" || state === "initialized" ? "connecting" : "offline");
        };

        const onStateChange = ({ current }: { current: string }) => apply(current);

        apply(pusher.connection.state);
        pusher.connection.bind("state_change", onStateChange);

        return () => {
            pusher.connection.unbind("state_change", onStateChange);
        };
    }, []);

    // Mobile browsers drop sockets in the background: re-check when the customer comes back.
    useEffect(() => {
        const onVisible = () => {
            if (document.visibilityState === "visible") {
                void refresh();
            }
        };

        document.addEventListener("visibilitychange", onVisible);

        return () => document.removeEventListener("visibilitychange", onVisible);
    }, [refresh]);

    // Slow fallback polling only while the live connection is down and the order is still in progress.
    useEffect(() => {
        if (connection === "live" || isFinal) {
            return;
        }

        const timer = window.setInterval(() => void refresh(), FALLBACK_POLL_MS);

        return () => window.clearInterval(timer);
    }, [connection, isFinal, refresh]);

    return { order, connection };
}

type PusherConnection = {
    state: string;
    bind: (event: string, callback: (states: { current: string }) => void) => void;
    unbind: (event: string, callback: (states: { current: string }) => void) => void;
};

export default function OrderTrackingClient({ initialOrder }: { initialOrder: TrackedOrder }) {
    const { order, connection } = useLiveOrder(initialOrder);
    const isClient = useIsClient();

    const steps = getTrackingSteps(order.order_type);
    const failed = isFailedStatus(order.status);
    const completed = order.status === "completed";
    const currentIndex = getCurrentStepIndex(order.order_type, order.status);
    const message = getStatusMessage(order.order_type, order.status);
    const progress = failed ? 100 : Math.round((currentIndex / (steps.length - 1)) * 100);

    // When each status was reached, for the timeline.
    const reachedAt = new Map(order.status_changes.map((change) => [change.status, change.at]));

    const CurrentIcon = failed ? XCircle : STEP_ICONS[steps[currentIndex]?.icon ?? "received"];
    const TypeIcon = ORDER_TYPE_ICONS[order.order_type] ?? ShoppingBag;

    const heroTone = failed
        ? "from-gray-700 to-gray-900"
        : completed
            ? "from-emerald-500 to-emerald-700"
            : "from-primary to-[#7a1810]";

    return (
        <div dir="rtl" className="min-h-screen bg-ui-menu-bg pb-16 font-sans text-gray-900">
            {/* Top bar */}
            <header className="sticky top-0 z-10 border-b border-ui-line bg-white/85 ">
                <div className="mx-auto flex h-16 max-w-xl items-center justify-between gap-3 px-4">
                    {order.restaurant.slug ? (
                        <Link
                            href={`/r/${order.restaurant.slug}`}
                            aria-label="العودة إلى المنيو"
                            className="rounded-xl p-2 transition-colors hover:bg-gray-100"
                        >
                            <ArrowRight className="size-5" />
                        </Link>
                    ) : (
                        <span className="size-9" />
                    )}

                    <div className="flex min-w-0 items-center gap-2.5">
                        <div className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-ui-line bg-white">
                            {order.restaurant.logo_url ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={order.restaurant.logo_url} alt="" className="size-full object-contain p-0.5" />
                            ) : (
                                <Store className="size-5 text-gray-300" />
                            )}
                        </div>
                        <span className="truncate font-semibold" dir="auto">
                            {order.restaurant.name}
                        </span>
                    </div>

                    <LiveBadge connection={connection} isFinal={isFinalStatus(order.status)} />
                </div>
            </header>

            <main className="mx-auto max-w-xl space-y-5 px-4 pt-5">
                {/* Current status */}
                <section
                    aria-live="polite"
                    className={`relative overflow-hidden rounded-[28px] bg-gradient-to-br ${heroTone} p-6 text-white transition-colors duration-700`}
                >
                    <div aria-hidden className="pointer-events-none absolute -left-16 -top-16 size-48 rounded-full bg-white/10" />
                    <div aria-hidden className="pointer-events-none absolute -bottom-20 left-10 size-40 rounded-full bg-white/5" />

                    <div className="relative flex items-center justify-between text-sm font-semibold text-white/80">
                        <span className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1">
                            <TypeIcon className="size-4" />
                            {ORDER_TYPE_LABELS[order.order_type]}
                            {order.order_type === "dine_in" && order.table_number && ` · طاولة ${order.table_number}`}
                        </span>
                        <span>طلب رقم #{order.order_number}</span>
                    </div>

                    <div key={order.status} className="relative mt-6 flex flex-col items-center text-center animate-in fade-in zoom-in-95 duration-500">
                        <div className="relative mb-4 flex size-24 items-center justify-center">
                            {!isFinalStatus(order.status) && (
                                <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-white/20 [animation-duration:2s]" />
                            )}
                            <span className="relative flex size-24 items-center justify-center rounded-full bg-white text-gray-900">
                                <CurrentIcon
                                    className={`size-11 ${failed ? "text-gray-700" : completed ? "text-emerald-600" : "text-primary"}`}
                                    strokeWidth={2}
                                />
                            </span>
                        </div>

                        <h1 className="text-2xl font-semibold leading-snug">{message.title}</h1>
                        <p className="mt-2 max-w-sm text-[15px] leading-relaxed text-white/85">{message.description}</p>
                    </div>

                    {!failed && (
                        <div className="relative mt-6">
                            <div className="h-2 overflow-hidden rounded-full bg-white/20">
                                <div
                                    className="h-full rounded-full bg-white transition-[width] duration-1000 ease-out"
                                    style={{ width: `${Math.max(progress, 6)}%` }}
                                />
                            </div>
                            <p className="mt-2 text-xs font-semibold text-white/75">
                                الخطوة {currentIndex + 1} من {steps.length}
                            </p>
                        </div>
                    )}
                </section>

                {/* Timeline */}
                {!failed && (
                    <section className="rounded-3xl border border-ui-line bg-white p-5">
                        <h2 className="mb-5 text-base font-semibold">مراحل الطلب</h2>

                        <ol>
                            {steps.map((step, index) => {
                                const done = index < currentIndex || (completed && index === currentIndex);
                                const active = index === currentIndex && !completed;
                                const Icon = STEP_ICONS[step.icon];
                                const at = reachedAt.get(step.status) ?? null;
                                const isLast = index === steps.length - 1;

                                return (
                                    <li key={step.status} className="relative flex gap-4 pb-6 last:pb-0">
                                        {!isLast && (
                                            <span
                                                aria-hidden
                                                className={`absolute right-[19px] top-10 h-[calc(100%-2.5rem)] w-0.5 rounded-full transition-colors duration-700 ${done ? "bg-primary" : "bg-gray-200"}`}
                                            />
                                        )}

                                        <span
                                            className={`relative z-[1] flex size-10 shrink-0 items-center justify-center rounded-full border-2 transition-all duration-500 ${
                                                done
                                                    ? "border-primary bg-primary text-white"
                                                    : active
                                                        ? "border-primary bg-primary/10 text-primary ring-4 ring-primary/10"
                                                        : "border-gray-200 bg-white text-gray-300"
                                            }`}
                                        >
                                            {done ? <Check className="size-5" strokeWidth={3} /> : <Icon className="size-5" />}
                                        </span>

                                        <div className="flex min-w-0 flex-1 items-center justify-between gap-3 pt-2">
                                            <span className={`font-semibold ${done || active ? "text-gray-900" : "text-gray-400"}`}>
                                                {step.label}
                                                {active && (
                                                    <span className="mr-2 inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 align-middle text-[11px] font-semibold text-primary">
                                                        الآن
                                                    </span>
                                                )}
                                            </span>
                                            {(done || active) && isClient && at && (
                                                <span className="shrink-0 text-xs font-semibold text-gray-400" dir="ltr">
                                                    {formatTime(at)}
                                                </span>
                                            )}
                                        </div>
                                    </li>
                                );
                            })}
                        </ol>
                    </section>
                )}

                {/* Where */}
                {order.branch.name && (
                    <section className="flex items-start gap-3 rounded-3xl border border-ui-line bg-white p-5">
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-ui-cream text-ui-ink">
                            {order.order_type === "dine_in" ? <HandPlatter className="size-5" /> : <MapPin className="size-5" />}
                        </span>
                        <div className="min-w-0">
                            <p className="text-xs font-semibold text-gray-400">
                                {order.order_type === "delivery" ? "يتم التحضير في فرع" : order.order_type === "dine_in" ? "أنت في فرع" : "استلم طلبك من فرع"}
                            </p>
                            <p className="font-semibold" dir="auto">{order.branch.name}</p>
                            {order.branch.address && (
                                <p className="mt-0.5 text-sm text-gray-500" dir="auto">{order.branch.address}</p>
                            )}
                            {order.arrival_minutes != null && (
                                <p className="mt-2 flex items-center gap-1.5 text-sm text-gray-500">
                                    <Clock className="size-4" aria-hidden="true" />
                                    وقت وصولك المتوقع: {formatArrivalTime(order.arrival_minutes)}
                                </p>
                            )}
                        </div>
                    </section>
                )}

                {/* Receipt */}
                <section className="rounded-3xl border border-ui-line bg-white p-5">
                    <h2 className="mb-4 flex items-center gap-2 text-base font-semibold">
                        <ReceiptText className="size-5 text-gray-400" />
                        تفاصيل الطلب
                    </h2>

                    <ul className="space-y-3">
                        {order.items.map((item, index) => (
                            <li key={`${item.meal_name}-${index}`} className="flex items-start justify-between gap-3 text-sm">
                                <div className="min-w-0">
                                    <p className="font-semibold" dir="auto">
                                        <span className="ml-1.5 inline-flex min-w-6 justify-center rounded-md bg-gray-100 px-1.5 text-xs font-semibold text-gray-600">
                                            {item.quantity}×
                                        </span>
                                        {item.meal_name}
                                    </p>
                                    {item.selected_options && item.selected_options.length > 0 && (
                                        <p className="mt-1 text-xs text-gray-400" dir="auto">
                                            {item.selected_options.map((option) => option.name).join("، ")}
                                        </p>
                                    )}
                                </div>
                                <span className="shrink-0 font-semibold">{formatIqd(item.total_price)}</span>
                            </li>
                        ))}
                    </ul>

                    <dl className="mt-5 space-y-2 border-t border-dashed border-gray-200 pt-4 text-sm">
                        {order.subtotal > 0 && order.subtotal !== order.total_price && (
                            <div className="flex justify-between text-gray-500">
                                <dt>المجموع الفرعي</dt>
                                <dd>{formatIqd(order.subtotal)}</dd>
                            </div>
                        )}
                        {order.meal_discount_total > 0 && (
                            <div className="flex justify-between text-emerald-600">
                                <dt>خصومات الوجبات</dt>
                                <dd>- {formatIqd(order.meal_discount_total)}</dd>
                            </div>
                        )}
                        {order.promo_discount_amount > 0 && (
                            <div className="flex justify-between text-emerald-600">
                                <dt>كود الخصم {order.promo_code && <span dir="ltr">({order.promo_code})</span>}</dt>
                                <dd>- {formatIqd(order.promo_discount_amount)}</dd>
                            </div>
                        )}
                        {order.order_type === "delivery" && order.delivery_fee > 0 && (
                            <div className="flex justify-between text-gray-500">
                                <dt>
                                    أجور التوصيل
                                    {order.delivery_area_name && <span> ({order.delivery_area_name})</span>}
                                </dt>
                                <dd>{formatIqd(order.delivery_fee)}</dd>
                            </div>
                        )}
                        <div className="flex justify-between pt-1 text-base font-semibold">
                            <dt>الإجمالي</dt>
                            <dd className="text-primary">{formatIqd(order.total_price)}</dd>
                        </div>
                    </dl>

                    {order.description && (
                        <p className="mt-4 rounded-2xl bg-gray-50 p-3 text-xs leading-relaxed text-gray-500" dir="auto">
                            {order.description}
                        </p>
                    )}
                </section>

                <p className="px-4 text-center text-xs leading-relaxed text-gray-400">
                    احتفظ برابط هذه الصفحة لمتابعة طلبك. تتحدّث الحالة تلقائياً بدون الحاجة لإعادة تحميل الصفحة.
                </p>

                {order.restaurant.slug && (
                    <Link
                        href={`/r/${order.restaurant.slug}`}
                        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-white py-3.5 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50"
                    >
                        العودة إلى المنيو
                    </Link>
                )}
            </main>
        </div>
    );
}

function LiveBadge({ connection, isFinal }: { connection: ConnectionState; isFinal: boolean }) {
    if (isFinal) {
        return <span className="w-16" />;
    }

    const styles: Record<ConnectionState, { label: string; dot: string; text: string }> = {
        live: { label: "مباشر", dot: "bg-emerald-500", text: "text-emerald-700 bg-emerald-50" },
        connecting: { label: "جارِ الاتصال", dot: "bg-amber-400", text: "text-amber-700 bg-amber-50" },
        offline: { label: "تحديث دوري", dot: "bg-gray-400", text: "text-gray-600 bg-gray-100" },
    };

    const style = styles[connection];

    return (
        <span className={`flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${style.text}`}>
            <span className="relative flex size-2">
                {connection === "live" && <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400" />}
                <span className={`relative size-2 rounded-full ${style.dot}`} />
            </span>
            {style.label}
        </span>
    );
}
