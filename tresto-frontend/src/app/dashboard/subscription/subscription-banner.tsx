"use client";

import Link from "next/link";
import { CalendarClock, Crown, MessageCircle } from "lucide-react";
import { useSubscription, WhatsAppSubscribeButton } from "./subscription-provider";
import { SUBSCRIPTION_TYPE_LABELS } from "@/models/restaurant-account";
import { buildRenewalWhatsAppLink } from "@/helpers/whatsapp";
import { daysUntil, formatDays, formatSubscriptionDate } from "@/helpers/subscription";

/**
 * Shown on every dashboard page while the subscription needs attention: it ends within a week,
 * it has ended and the free extra days are running, or it has ended for good. Restaurants that
 * never subscribed see the free-plan (read-only) notice instead.
 */
export default function SubscriptionBanner() {
    const { canManage, restaurantName, subscription } = useSubscription();
    const state = subscription?.state;

    if (subscription && (state === "expiring_soon" || state === "grace" || state === "expired")) {
        const planLabel = SUBSCRIPTION_TYPE_LABELS[subscription.plan]?.ar ?? subscription.plan;
        const endDate = formatSubscriptionDate(subscription.expires_at);
        const graceEndDate = formatSubscriptionDate(subscription.grace_ends_at);
        const graceDays = formatDays(subscription.grace_days);
        const urgent = state !== "expiring_soon";

        let title: string;
        let body: React.ReactNode;

        if (state === "expiring_soon") {
            const left = daysUntil(subscription.expires_at) ?? 0;
            title = "اشتراكك سينتهي قريباً";
            body = (
                <>
                    ينتهي اشتراكك في الباقة {planLabel} بتاريخ {endDate}{" "}
                    <span suppressHydrationWarning>({left > 0 ? `متبقي ${formatDays(left)}` : "اليوم"})</span>.
                    بعد انتهائه تحصل على تمديد مجاني لمدة {graceDays}، ثم تصبح لوحة التحكم للعرض فقط حتى تجدد الاشتراك.
                </>
            );
        } else if (state === "grace") {
            const left = daysUntil(subscription.grace_ends_at) ?? 0;
            title = "انتهى اشتراكك، وأنت الآن في فترة التمديد المجاني";
            body = (
                <>
                    انتهى اشتراكك بتاريخ {endDate}. يمكنك الاستمرار في استخدام كل المميزات حتى {graceEndDate}{" "}
                    <span suppressHydrationWarning>({left > 0 ? `متبقي ${formatDays(left)}` : "اليوم"})</span>، بعدها تصبح
                    لوحة التحكم للعرض فقط حتى تجدد الاشتراك.
                </>
            );
        } else {
            title = "انتهى اشتراكك وانتهت فترة التمديد المجاني";
            body = (
                <>
                    أصبحت لوحة التحكم للعرض فقط منذ {graceEndDate}. ما زال زبائنك يستطيعون الطلب، لكن لا يمكنك إضافة
                    الوجبات والفروع والعروض أو تعديلها حتى تجدد الاشتراك.
                </>
            );
        }

        return (
            <div className="mx-auto max-w-[1192px] px-4 pt-6 sm:px-6 lg:px-8 print:hidden">
                <section
                    dir="rtl"
                    role={urgent ? "alert" : "status"}
                    className={`rounded-2xl border p-5 text-right ${urgent ? "border-red-200 bg-ui-context-bg" : "border-[#f0d9a8] bg-ui-upload-bg"}`}
                >
                    <div className="flex items-start gap-3">
                        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${urgent ? "bg-red-100" : "bg-amber-100"}`}>
                            <CalendarClock className={`h-6 w-6 ${urgent ? "text-ui-accent" : "text-amber-600"}`} />
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="font-semibold text-gray-950">{title}</p>
                            <p className="mt-1 text-sm leading-relaxed text-gray-700">{body}</p>
                        </div>
                    </div>

                    <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                        <a
                            href={buildRenewalWhatsAppLink(restaurantName, planLabel)}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#25D366] px-5 py-3 font-semibold text-white transition hover:bg-[#1ebe5a]"
                        >
                            <MessageCircle className="h-5 w-5" />
                            جدّد اشتراكك عبر واتساب
                        </a>
                        <Link
                            href="/dashboard/subscription"
                            className="inline-flex items-center justify-center rounded-xl border border-ui-line bg-white px-5 py-3 font-semibold text-ui-ink transition hover:border-ui-accent"
                        >
                            تفاصيل الاشتراك
                        </Link>
                    </div>
                </section>
            </div>
        );
    }

    if (canManage) {
        return null;
    }

    return (
        <div className="mx-auto max-w-[1192px] px-4 pt-6 sm:px-6 lg:px-8 print:hidden"><section dir="rtl" className="rounded-2xl border border-[#f0d9a8] bg-ui-upload-bg p-5 text-right">
            <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100">
                    <Crown className="h-6 w-6 text-amber-600" />
                </div>
                <div className="min-w-0 flex-1">
                    <p className="font-semibold text-gray-950">أنت على الباقة المجانية (للعرض فقط)</p>
                    <p className="mt-1 text-sm leading-relaxed text-gray-700">
                        لإضافة الوجبات والفروع والموظفين والعروض أو تعديلها أو حذفها، تواصل معنا عبر واتساب
                        للاشتراك وتفعيل حسابك.
                    </p>
                </div>
            </div>

            <WhatsAppSubscribeButton restaurantName={restaurantName} className="mt-4 w-full" />
        </section></div>
    );
}
