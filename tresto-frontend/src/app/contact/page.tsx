import type { Metadata } from "next";
import Link from "next/link";
import { MessageCircle, CreditCard, Headset, Clock } from "lucide-react";
import { buildWhatsAppLink, WHATSAPP_NUMBER } from "@/helpers/whatsapp";
import PublicShell, { InfoPageLayout } from "@/components/public/public-shell";
import { PLATFORM_NAME } from "@/lib/brand";

export const metadata: Metadata = {
    title: "اتصل بنا",
    description: `تواصل مع فريق ${PLATFORM_NAME} للاستفسارات والاشتراكات والدعم الفني.`,
};

const subscriptionSteps = [
    {
        icon: MessageCircle,
        title: "1. تواصل مع المبيعات",
        text: "اختر الباقة المناسبة وتواصل مع فريق المبيعات عبر WhatsApp لإكمال إجراءات الاشتراك.",
    },
    {
        icon: CreditCard,
        title: "2. أكمل الدفع",
        text: "ادفع قيمة الاشتراك باستخدام بطاقة Visa أو Mastercard عبر وسيلة الدفع المعتمدة.",
    },
    {
        icon: Headset,
        title: "3. تفعيل الحساب",
        text: "بعد تأكيد الدفع، يقوم فريق دعم العملاء بتفعيل حسابك مباشرة لتبدأ باستخدام المنصة.",
    },
];

export default function ContactPage() {
    const whatsapp = buildWhatsAppLink(`مرحباً، أرغب بالاستفسار عن خدمات ${PLATFORM_NAME}.`);

    return (
        <PublicShell>
            <InfoPageLayout
                eyebrow="نحن هنا لمساعدتك"
                title="تواصل معنا"
                intro={
                    <p>
                        لديك استفسار أو ترغب بالاشتراك في <bdi>{PLATFORM_NAME}</bdi>؟ تواصل مع فريقنا عبر WhatsApp
                        وسنكون سعداء بمساعدتك.
                    </p>
                }
                panel={
                    <>
                        <h2 className="text-[23px] font-semibold">ملاحظة حول الاشتراك</h2>
                        <p className="mt-3 text-[15px] leading-7 opacity-90">
                            يتم الاشتراك حصرياً من خلال التواصل مع فريق المبيعات عبر WhatsApp وإتمام الدفع باستخدام
                            Visa أو Mastercard. بعد تأكيد الدفع، يقوم فريق دعم العملاء بتفعيل الحساب فوراً.
                        </p>
                        <Link
                            href="/pricing"
                            className="mt-6 inline-flex h-[46px] w-full items-center justify-center rounded-[10px] bg-white text-[15px] font-semibold text-ui-accent hover:bg-ui-cream"
                        >
                            استعرض الأسعار والباقات
                        </Link>
                    </>
                }
            >
                <div className="divide-y divide-ui-line border-y border-ui-line">
                    <section className="py-8">
                        <h2 className="text-[23px] font-semibold">تواصل عبر WhatsApp</h2>
                        <p className="mt-3 text-[15px] leading-7 text-ui-muted">
                            يمكنك التواصل معنا للاستفسار عن الباقات أو طلب الاشتراك أو الحصول على الدعم الفني. أرسل
                            رسالتك وسيقوم الفريق بمساعدتك.
                        </p>
                        <p className="mt-2 text-[15px] text-ui-ink">
                            <bdi dir="ltr">+{WHATSAPP_NUMBER}</bdi>
                        </p>
                        <a
                            href={whatsapp}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-6 inline-flex h-[46px] items-center gap-2 rounded-[10px] bg-ui-accent px-6 text-[15px] font-semibold text-white hover:bg-[#9a1e14]"
                        >
                            <MessageCircle className="size-5" strokeWidth={1.7} />
                            تحدث معنا الآن
                        </a>
                    </section>

                    <section className="flex items-start gap-4 py-8">
                        <span className="flex size-[52px] shrink-0 items-center justify-center rounded-[14px] bg-white text-ui-accent ring-1 ring-ui-line">
                            <Clock className="size-6" strokeWidth={1.7} />
                        </span>
                        <div>
                            <h2 className="text-[23px] font-semibold">أفضل أوقات التواصل</h2>
                            <p className="mt-2 text-[15px] leading-7 text-ui-muted">
                                ننصح بالتواصل من الساعة 10 صباحاً حتى 6 مساءً، بتوقيت العراق، للحصول على استجابة أسرع
                                خلال أيام العمل.
                            </p>
                        </div>
                    </section>

                    <section className="py-8">
                        <h2 className="text-[23px] font-semibold">كيف تشترك في <bdi>{PLATFORM_NAME}</bdi>؟</h2>
                        <div className="mt-6 grid gap-5 md:grid-cols-3">
                            {subscriptionSteps.map((step) => (
                                <div key={step.title} className="rounded-[18px] border border-ui-line bg-white p-6">
                                    <span className="flex size-[52px] items-center justify-center rounded-[14px] bg-ui-cream text-ui-accent">
                                        <step.icon className="size-6" strokeWidth={1.7} />
                                    </span>
                                    <h3 className="mt-5 text-lg font-semibold">{step.title}</h3>
                                    <p className="mt-2 text-[15px] leading-7 text-ui-muted">{step.text}</p>
                                </div>
                            ))}
                        </div>
                    </section>
                </div>
            </InfoPageLayout>
        </PublicShell>
    );
}
