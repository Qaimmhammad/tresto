import type { Metadata } from "next";
import { Check, MessageCircle, X } from "lucide-react";
import { buildEnterpriseWhatsAppLink, buildPlanWhatsAppLink } from "@/helpers/whatsapp";
import PublicShell from "@/components/public/public-shell";
import { PLATFORM_NAME } from "@/lib/brand";

export const metadata: Metadata = {
    title: "الأسعار والباقات",
    description: `اختر باقة ${PLATFORM_NAME} المناسبة لمطعمك.`,
};

export default function PricingPage() {
    // The featured plan comes first so it sits on the right in the Arabic reading order.
    const plans = [
        {
            name: "Pro",
            price: "69,000",
            description: "للمطاعم التي تحتاج إلى إدارة أكثر تقدماً ومرونة.",
            features: [
                "جميع مميزات الباقة الأساسية",
                "وجبات غير محدودة",
                "إدارة حتى 3 فروع",
                "إدارة الطاولات",
                "رموز QR للطاولات",
                "إدارة الطلبات عبر الفروع",
            ],
            unavailable: [] as string[],
            featured: true,
        },
        {
            name: "الباقة الأساسية",
            price: "49,000",
            description: "للمطاعم التي تحتاج إلى الأدوات الأساسية لإدارة أعمالها.",
            features: [
                "إدارة قائمة الطعام",
                "استقبال وإدارة الطلبات",
                "صفحة إلكترونية للمطعم",
                "لوحة تحكم متكاملة",
                "فرع واحد",
                "حد أقصى 30 وجبة",
            ],
            unavailable: [
                "إدارة الطاولات",
                "رموز QR",
                "الفروع المتعددة",
                "وجبات غير محدودة",
            ],
            featured: false,
        },
    ];

    return (
        <PublicShell>
            <div className="mx-auto w-full max-w-[1320px] px-5 pb-24 pt-10 md:px-[60px] min-[1440px]:px-0">
                <span className="inline-flex h-7 items-center rounded-[14px] bg-ui-active-bg px-3 text-xs font-semibold text-ui-accent">
                    باقات الاشتراك
                </span>
                <h1 className="mt-4 text-4xl font-semibold md:text-[50px] md:leading-tight">اختر الباقة المناسبة لك</h1>
                <p className="mt-4 text-lg text-ui-muted">أسعار واضحة، ومميزات تناسب احتياجات مطعمك.</p>

                <div className="mt-12 grid max-w-[1032px] gap-8 md:grid-cols-2">
                    {plans.map((plan) => {
                        const red = plan.featured;
                        return (
                            <article
                                key={plan.name}
                                className={`flex flex-col rounded-3xl p-8 md:min-h-[667px] ${red ? "bg-ui-accent text-ui-cream" : "border border-ui-line bg-white text-ui-ink"}`}
                            >
                                <div className="flex items-center justify-between gap-3">
                                    <h2 className="text-2xl font-semibold">{plan.name}</h2>
                                    {red && (
                                        <span className="inline-flex h-7 items-center rounded-[14px] bg-ui-cream px-3 text-xs font-semibold text-ui-accent">
                                            الخيار الأفضل
                                        </span>
                                    )}
                                </div>
                                <p className={`mt-3 text-[15px] leading-7 ${red ? "opacity-90" : "text-ui-muted"}`}>{plan.description}</p>

                                <div className="mt-8 flex items-baseline gap-2">
                                    <span className="text-[44px] font-semibold leading-none md:text-[55px]">{plan.price}</span>
                                    <span className={`text-[15px] ${red ? "opacity-90" : "text-ui-muted"}`}>د.ع / شهرياً</span>
                                </div>

                                <ul className={`mt-8 space-y-4 border-t pt-8 text-[15px] ${red ? "border-white/25" : "border-ui-line"}`}>
                                    {plan.features.map((feature) => (
                                        <li key={feature} className="flex items-center gap-3">
                                            <Check className={`size-5 shrink-0 ${red ? "" : "text-ui-positive"}`} strokeWidth={1.7} />
                                            {feature}
                                        </li>
                                    ))}
                                    {plan.unavailable.map((feature) => (
                                        <li key={feature} className="flex items-center gap-3 text-ui-muted">
                                            <X className="size-5 shrink-0" strokeWidth={1.7} />
                                            <span>
                                                {feature}
                                                <span className="sr-only"> (غير متوفرة)</span>
                                            </span>
                                        </li>
                                    ))}
                                </ul>

                                <a
                                    href={buildPlanWhatsAppLink(plan.name, plan.price)}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={`mt-auto inline-flex h-[52px] w-full items-center justify-center gap-2 rounded-[10px] text-[15px] font-semibold transition-colors ${red ? "mt-10 bg-white text-ui-accent hover:bg-ui-cream" : "mt-10 bg-ui-accent text-white hover:bg-[#9a1e14]"}`}
                                >
                                    <MessageCircle className="size-5" strokeWidth={1.7} />
                                    اشترك الآن عبر WhatsApp
                                </a>
                            </article>
                        );
                    })}
                </div>

                <div className="mt-12 max-w-[1032px] rounded-3xl border border-ui-line bg-white p-8">
                    <h2 className="text-2xl font-semibold">تدير شركة أو سلسلة مطاعم كبيرة؟</h2>
                    <p className="mt-3 leading-8 text-ui-muted">
                        تحتاج إلى عدد أكبر من الفروع أو حلول مخصصة؟
                        تواصل مع فريقنا للحصول على عرض يناسب احتياجات شركتك.
                    </p>
                    <a
                        href={buildEnterpriseWhatsAppLink()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-6 inline-flex h-[46px] items-center gap-2 rounded-[10px] border border-ui-line bg-white px-5 text-[15px] font-semibold text-ui-ink hover:border-ui-accent hover:text-ui-accent"
                    >
                        <MessageCircle className="size-5" strokeWidth={1.7} />
                        اطلب عرضاً مخصصاً عبر WhatsApp
                    </a>
                </div>
            </div>
        </PublicShell>
    );
}
