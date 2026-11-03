
import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "شروط الاستخدام | Tresto",
    description: "شروط وأحكام استخدام منصة Tresto.",
};

export default function TermsPage() {
    const sections = [
        ["طبيعة الخدمة", "توفر Tresto أدوات رقمية لإدارة المطاعم وقوائم الطعام والطلبات والفروع والطاولات وفق الباقة المختارة."],
        ["الحسابات", "يجب تقديم معلومات صحيحة عند التسجيل، ويتحمل المستخدم مسؤولية الحفاظ على سرية بيانات الدخول والأنشطة التي تتم من خلال حسابه."],
        ["الاشتراكات", "تتوفر الباقة الأساسية بسعر 49,000 دينار عراقي شهرياً، وباقة Pro بسعر 69,000 دينار عراقي شهرياً. تختلف المميزات حسب الباقة."],
        ["الدفع والتفعيل", "يتم الاشتراك بالتواصل مع فريق المبيعات عبر WhatsApp والدفع باستخدام Visa أو Mastercard. يتم تفعيل الحساب بعد تأكيد الدفع."],
        ["الاستخدام المقبول", "يلتزم المستخدم بعدم محاولة اختراق المنصة أو تعطيل خدماتها أو استخدامها لأغراض غير قانونية."],
        ["المحتوى", "يتحمل صاحب المطعم مسؤولية صحة ومشروعية المحتوى الذي يضيفه، بما في ذلك الوجبات والأسعار والصور والمعلومات."],
        ["توفر الخدمة", "نسعى لتوفير خدمة مستقرة، ولكن قد تحدث انقطاعات مؤقتة بسبب الصيانة أو الأعطال أو الظروف الخارجة عن إرادتنا."],
        ["تعليق الحساب", "يجوز اتخاذ إجراءات مناسبة، بما في ذلك تعليق الحساب، عند وجود استخدام مخالف لهذه الشروط."],
        ["التعديلات", "نحتفظ بحق تعديل هذه الشروط عند الحاجة، وسيتم نشر النسخة المحدثة على هذه الصفحة."],
    ];

    return (
        <main dir="rtl" className="min-h-screen bg-[#FDFCFE] px-6 py-20 text-gray-900">
            <div className="mx-auto max-w-4xl">
                <span className="font-bold text-[#B42318]">الشروط والأحكام</span>
                <h1 className="mt-4 text-4xl font-extrabold">شروط الاستخدام</h1>
                <p className="mt-5 leading-8 text-gray-500">
                    يرجى قراءة الشروط التالية بعناية قبل استخدام منصة Tresto.
                    باستخدامك للمنصة فإنك توافق على الالتزام بها.
                </p>

                <p className="mt-8 text-sm text-gray-400">آخر تحديث: 3 نوفمبر 2026</p>

                <div className="mt-10 space-y-5">
                    {sections.map(([title, description], index) => (
                        <section key={title} className="rounded-2xl border border-gray-100 bg-white p-7">
                            <h2 className="text-lg font-bold">{index + 1}. {title}</h2>
                            <p className="mt-3 leading-8 text-gray-500">{description}</p>
                        </section>
                    ))}
                </div>

                <a href="/contact" className="mt-10 inline-block font-bold text-[#B42318] underline">
                    اتصل بنا للاستفسارات
                </a>
            </div>
        </main>
    );
}
