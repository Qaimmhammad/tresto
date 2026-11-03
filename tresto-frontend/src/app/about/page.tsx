
import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "ما هو Tresto؟",
    description: "تعرف على منصة Tresto لإدارة المطاعم.",
};

export default function AboutPage() {
    return (
        <main dir="rtl" className="min-h-screen bg-[#FDFCFE] px-6 py-20 text-gray-900">
            <div className="mx-auto max-w-5xl">
                <span className="text-sm font-bold text-[#B42318]">من نحن</span>
                <h1 className="mt-4 text-4xl font-extrabold">ما هو Tresto؟</h1>
                <p className="mt-6 max-w-3xl text-lg leading-9 text-gray-500">
                    Tresto هي منصة رقمية متخصصة في إدارة المطاعم،
                    تهدف إلى تسهيل العمليات اليومية وتحسين تجربة
                    العملاء من خلال توفير أدوات متكاملة لإدارة
                    قوائم الطعام والطلبات والفروع والطاولات.
                </p>

                <div className="mt-14 grid gap-6 md:grid-cols-3">
                    {[
                        ["إدارة قوائم الطعام", "أنشئ قوائم طعام رقمية وأدر الوجبات والأسعار بسهولة."],
                        ["إدارة الطلبات", "استقبل طلبات العملاء وتابعها من لوحة تحكم واحدة."],
                        ["إدارة المطاعم", "نظم عمليات مطعمك ووفّر الوقت والجهد."],
                    ].map(([title, description]) => (
                        <div key={title} className="rounded-2xl border bg-white p-7">
                            <h2 className="text-xl font-bold">{title}</h2>
                            <p className="mt-4 leading-8 text-gray-500">{description}</p>
                        </div>
                    ))}
                </div>

                <div className="mt-16 rounded-3xl bg-[#B42318] p-10 text-center text-white">
                    <h2 className="text-2xl font-bold">جاهز لتطوير مطعمك؟</h2>
                    <p className="mt-3 text-red-100">ابدأ رحلتك مع Tresto اليوم.</p>
                    <a href="/pricing" className="mt-6 inline-block rounded-xl bg-white px-7 py-3 font-bold text-[#B42318]">
                        استعرض الأسعار
                    </a>
                </div>
            </div>
        </main>
    );
}
