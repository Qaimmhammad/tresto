
import type { Metadata } from "next";
import { MessageCircle } from "lucide-react";
import { buildEnterpriseWhatsAppLink, buildPlanWhatsAppLink } from "@/helpers/whatsapp";

export const metadata: Metadata = {
    title: "الأسعار والباقات | Eatro",
    description: "اختر باقة Eatro المناسبة لمطعمك.",
};

export default function PricingPage() {
    const plans = [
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
            unavailable: [],
            featured: true,
        },
    ];

    return (
        <main dir="rtl" className="min-h-screen bg-[#FDFCFE] px-6 py-20 text-gray-900">
            <div className="mx-auto max-w-5xl">
                <div className="text-center">
                    <span className="font-bold text-[#B42318]">باقات الاشتراك</span>
                    <h1 className="mt-4 text-4xl font-extrabold">اختر الباقة المناسبة لك</h1>
                    <p className="mt-5 text-gray-500">أسعار واضحة، ومميزات تناسب احتياجات مطعمك.</p>
                </div>

                <div className="mt-14 grid gap-7 md:grid-cols-2">
                    {plans.map((plan) => (
                        <div key={plan.name} className={`flex flex-col rounded-3xl border bg-white p-8 ${plan.featured ? "border-[#B42318] border-2 shadow-xl shadow-red-100" : "border-gray-200"}`}>
                            {plan.featured && (
                                <span className="w-fit rounded-full bg-red-50 px-4 py-2 text-sm font-bold text-[#B42318]">
                                    الخيار الأفضل
                                </span>
                            )}

                            <h2 className="mt-5 text-2xl font-extrabold">{plan.name}</h2>
                            <p className="mt-3 text-sm leading-7 text-gray-500">{plan.description}</p>

                            <div className="my-7">
                                <span className="text-4xl font-extrabold">{plan.price}</span>
                                <span className="mr-2 text-gray-500">د.ع / شهرياً</span>
                            </div>

                            <div className="border-t pt-6">
                                <h3 className="mb-5 font-bold">المميزات</h3>
                                <ul className="space-y-4 text-sm">
                                    {plan.features.map((feature) => (
                                        <li key={feature} className="flex gap-3 text-gray-600">
                                            <span className="text-green-600">✓</span>
                                            {feature}
                                        </li>
                                    ))}
                                    {plan.unavailable.map((feature) => (
                                        <li key={feature} className="flex gap-3 text-gray-400">
                                            <span>✕</span>
                                            {feature}
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <a
                                href={buildPlanWhatsAppLink(plan.name, plan.price)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`mt-10 inline-flex items-center justify-center gap-2 rounded-xl py-4 text-center font-bold ${plan.featured ? "bg-[#B42318] text-white hover:bg-[#941C13]" : "border border-[#B42318] text-[#B42318] hover:bg-red-50"}`}
                            >
                                <MessageCircle size={20} />
                                اشترك الآن عبر WhatsApp
                            </a>
                        </div>
                    ))}
                </div>

                <div className="mt-14 rounded-3xl bg-gray-50 p-9 text-center">
                    <h2 className="text-2xl font-bold">تدير شركة أو سلسلة مطاعم كبيرة؟</h2>
                    <p className="mt-4 leading-8 text-gray-500">
                        تحتاج إلى عدد أكبر من الفروع أو حلول مخصصة؟
                        تواصل مع فريقنا للحصول على عرض يناسب احتياجات شركتك.
                    </p>
                    <a
                        href={buildEnterpriseWhatsAppLink()}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-5 inline-flex items-center gap-2 font-bold text-[#B42318] underline underline-offset-4"
                    >
                        <MessageCircle size={18} />
                        اطلب عرضاً مخصصاً عبر WhatsApp
                    </a>
                </div>
            </div>
        </main>
    );
}
