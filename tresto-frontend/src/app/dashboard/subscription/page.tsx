import { redirect } from "next/navigation";
import { CalendarClock, Check, Crown, MessageCircle, X } from "lucide-react";
import { getCurrentUser } from "@/app/api/auth/user";
import { AdminPage, AdminPageHeader } from "@/components/admin/admin-page";
import { SUBSCRIPTION_TYPE_LABELS, type SubscriptionState } from "@/models/restaurant-account";
import { PAID_PLANS } from "@/lib/plans";
import { buildPlanWhatsAppLink, buildRenewalWhatsAppLink, WHATSAPP_NUMBER } from "@/helpers/whatsapp";
import { daysUntil, formatDays, formatSubscriptionDate } from "@/helpers/subscription";

const STATE_BADGES: Record<SubscriptionState, { label: string; className: string }> = {
    none: { label: "فعّال", className: "bg-ui-available-bg text-ui-positive" },
    active: { label: "فعّال", className: "bg-ui-available-bg text-ui-positive" },
    expiring_soon: { label: "ينتهي قريباً", className: "bg-ui-pending-bg text-ui-accent" },
    grace: { label: "في فترة التمديد المجاني", className: "bg-ui-context-bg text-ui-accent" },
    expired: { label: "منتهي", className: "bg-ui-context-bg text-ui-accent" },
};

/**
 * The restaurant's plan: what it includes, how much of it is used, when it ends, and how to renew
 * or upgrade (by WhatsApp; there is no online payment).
 */
export default async function SubscriptionPage() {
    const current = await getCurrentUser();

    if (!current?.restaurant) {
        redirect("/login");
    }

    const restaurant = current.restaurant;
    const subscription = restaurant.subscription;
    const paidPlan = subscription?.plan ?? restaurant.subscription_type;
    const isFree = paidPlan === "free";
    const planLabel = SUBSCRIPTION_TYPE_LABELS[paidPlan]?.ar ?? paidPlan;
    const state: SubscriptionState = subscription?.state ?? "none";
    const badge = isFree ? { label: "للعرض فقط", className: "bg-ui-admin-bg text-ui-muted" } : STATE_BADGES[state];
    const features = restaurant.plan_features;
    const usage = current.plan_usage ?? { meals: 0, branches: 0 };

    const endDate = formatSubscriptionDate(subscription?.expires_at ?? null);
    const graceEndDate = formatSubscriptionDate(subscription?.grace_ends_at ?? null);
    const daysLeft = daysUntil(subscription?.expires_at ?? null);
    const graceDays = formatDays(subscription?.grace_days ?? 3);

    const usageRows = [
        { label: "الوجبات", used: usage.meals, limit: features.meals_limit },
        { label: "الفروع", used: usage.branches, limit: features.branches_limit },
    ];

    return (
        <AdminPage>
            <AdminPageHeader
                title="الاشتراك"
                description="باقتك الحالية وتاريخ انتهائها، وكيفية التجديد أو الترقية."
            />

            {/* Current plan */}
            <section className="rounded-2xl border border-ui-line bg-white p-6">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <span className="flex size-12 items-center justify-center rounded-[14px] bg-ui-cream text-ui-accent">
                            <Crown className="size-6" strokeWidth={1.7} />
                        </span>
                        <div>
                            <p className="text-sm text-ui-muted">الباقة الحالية</p>
                            <p className="text-2xl font-semibold">{planLabel}</p>
                        </div>
                    </div>
                    <span className={`inline-flex h-7 items-center rounded-[14px] px-3 text-xs font-semibold ${badge.className}`}>
                        {badge.label}
                    </span>
                </div>

                <div className="mt-6 grid gap-4 border-t border-ui-line pt-6 sm:grid-cols-2">
                    <div className="flex items-start gap-3">
                        <CalendarClock className="mt-0.5 size-5 shrink-0 text-ui-accent" strokeWidth={1.7} />
                        <div>
                            <p className="text-sm text-ui-muted">تاريخ الانتهاء</p>
                            {isFree ? (
                                <p className="font-semibold">الباقة المجانية لا تنتهي</p>
                            ) : endDate ? (
                                <>
                                    <p className="font-semibold">{endDate}</p>
                                    <p className="mt-1 text-sm text-ui-muted">
                                        {state === "active" || state === "expiring_soon"
                                            ? daysLeft && daysLeft > 0
                                                ? `متبقي ${formatDays(daysLeft)}`
                                                : "ينتهي اليوم"
                                            : state === "grace"
                                              ? `التمديد المجاني حتى ${graceEndDate}`
                                              : `انتهى التمديد المجاني في ${graceEndDate}`}
                                    </p>
                                </>
                            ) : (
                                <p className="font-semibold">بدون تاريخ انتهاء</p>
                            )}
                        </div>
                    </div>

                    <div>
                        <p className="text-sm text-ui-muted">الاستخدام</p>
                        <ul className="mt-1 space-y-1.5 text-[15px]">
                            {usageRows.map((row) => (
                                <li key={row.label} className="flex items-center justify-between gap-3">
                                    <span>{row.label}</span>
                                    <span className="font-semibold">
                                        {row.used.toLocaleString("en-US")}
                                        {" / "}
                                        {row.limit === null ? "غير محدود" : row.limit.toLocaleString("en-US")}
                                    </span>
                                </li>
                            ))}
                            <li className="flex items-center justify-between gap-3">
                                <span>الطاولات ورموز QR</span>
                                <span className="font-semibold">{features.allows_tables ? "متاحة" : "غير متاحة"}</span>
                            </li>
                        </ul>
                    </div>
                </div>

                {!isFree && (
                    <p className="mt-6 rounded-[10px] bg-ui-admin-bg px-4 py-3 text-sm leading-relaxed text-ui-muted">
                        عند انتهاء الاشتراك تحصل على تمديد مجاني لمدة {graceDays}. بعدها تصبح لوحة التحكم للعرض فقط
                        (يستمر استقبال الطلبات) حتى تجدد الاشتراك.
                    </p>
                )}

                {!isFree && (
                    <a
                        href={buildRenewalWhatsAppLink(restaurant.name, planLabel)}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-5 inline-flex h-[48px] w-full items-center justify-center gap-2 rounded-[10px] bg-[#25D366] px-5 font-semibold text-white transition hover:bg-[#1ebe5a] sm:w-auto"
                    >
                        <MessageCircle className="size-5" />
                        جدّد اشتراكك عبر واتساب
                    </a>
                )}
            </section>

            {/* Plans */}
            <section aria-labelledby="plans-heading" className="space-y-4">
                <div>
                    <h2 id="plans-heading" className="text-xl font-semibold">{isFree ? "اختر باقة" : "الترقية أو تغيير الباقة"}</h2>
                    <p className="mt-1 text-sm text-ui-muted">
                        الاشتراك والدفع يتمان عبر التواصل معنا على واتساب: <bdi dir="ltr">+{WHATSAPP_NUMBER}</bdi>
                    </p>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                    {PAID_PLANS.map((plan) => {
                        const isCurrent = plan.id === paidPlan;
                        return (
                            <article
                                key={plan.id}
                                className={`flex flex-col rounded-2xl border bg-white p-6 ${isCurrent ? "border-ui-accent ring-1 ring-ui-accent" : "border-ui-line"}`}
                            >
                                <div className="flex items-center justify-between gap-3">
                                    <h3 className="text-lg font-semibold">{plan.name}</h3>
                                    {isCurrent && (
                                        <span className="inline-flex h-7 items-center rounded-[14px] bg-ui-active-bg px-3 text-xs font-semibold text-ui-accent">
                                            باقتك الحالية
                                        </span>
                                    )}
                                </div>
                                <p className="mt-2 text-sm text-ui-muted">{plan.description}</p>
                                <p className="mt-4">
                                    <span className="text-3xl font-semibold">{plan.price}</span>
                                    <span className="mr-1 text-sm text-ui-muted">د.ع / شهرياً</span>
                                </p>
                                <ul className="mt-4 space-y-2 text-sm">
                                    {plan.features.map((feature) => (
                                        <li key={feature} className="flex items-center gap-2">
                                            <Check className="size-4 shrink-0 text-ui-positive" strokeWidth={2} />
                                            {feature}
                                        </li>
                                    ))}
                                    {plan.unavailable.map((feature) => (
                                        <li key={feature} className="flex items-center gap-2 text-ui-muted">
                                            <X className="size-4 shrink-0" strokeWidth={2} />
                                            <span>
                                                {feature}
                                                <span className="sr-only"> (غير متوفرة)</span>
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                                <a
                                    href={
                                        isCurrent
                                            ? buildRenewalWhatsAppLink(restaurant.name, planLabel)
                                            : buildPlanWhatsAppLink(plan.name, plan.price)
                                    }
                                    target="_blank"
                                    rel="noreferrer"
                                    className="mt-6 inline-flex h-[46px] items-center justify-center gap-2 rounded-[10px] bg-ui-accent px-5 text-[15px] font-semibold text-white transition hover:bg-[#9a1e14]"
                                >
                                    <MessageCircle className="size-5" strokeWidth={1.7} />
                                    {isCurrent ? "تجديد هذه الباقة" : "اطلب هذه الباقة"}
                                </a>
                            </article>
                        );
                    })}
                </div>
            </section>
        </AdminPage>
    );
}
