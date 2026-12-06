import type { Metadata } from "next";
import Link from "next/link";
import PublicShell, { InfoPageLayout } from "@/components/public/public-shell";
import { PLATFORM_NAME } from "@/lib/brand";

export const metadata: Metadata = {
    title: `ما هو ${PLATFORM_NAME}؟`,
    description: `تعرف على منصة ${PLATFORM_NAME} لإدارة المطاعم.`,
};

export default function AboutPage() {
    return (
        <PublicShell>
            <InfoPageLayout
                eyebrow="من نحن"
                title={`ما هو ${PLATFORM_NAME}؟`}
                intro={
                    <p>
                        <bdi>{PLATFORM_NAME}</bdi> هي منصة رقمية متخصصة في إدارة المطاعم، تهدف إلى تسهيل العمليات
                        اليومية وتحسين تجربة العملاء من خلال توفير أدوات متكاملة لإدارة قوائم الطعام والطلبات والفروع
                        والطاولات.
                    </p>
                }
                panel={
                    <>
                        <h2 className="text-[23px] font-semibold">جاهز لتطوير مطعمك؟</h2>
                        <p className="mt-3 text-[15px] leading-7 opacity-90">ابدأ رحلتك مع <bdi>{PLATFORM_NAME}</bdi> اليوم.</p>
                        <Link
                            href="/pricing"
                            className="mt-6 inline-flex h-[46px] w-full items-center justify-center rounded-[10px] bg-white text-[15px] font-semibold text-ui-accent hover:bg-ui-cream"
                        >
                            استعرض الأسعار
                        </Link>
                    </>
                }
            >
                <div className="divide-y divide-ui-line border-y border-ui-line">
                    {[
                        ["إدارة قوائم الطعام", "أنشئ قوائم طعام رقمية وأدر الوجبات والأسعار بسهولة."],
                        ["إدارة الطلبات", "استقبل طلبات العملاء وتابعها من لوحة تحكم واحدة."],
                        ["إدارة المطاعم", "نظم عمليات مطعمك ووفّر الوقت والجهد."],
                    ].map(([title, description]) => (
                        <section key={title} className="py-7">
                            <h2 className="text-[23px] font-semibold">{title}</h2>
                            <p className="mt-2 text-[15px] leading-7 text-ui-muted">{description}</p>
                        </section>
                    ))}
                </div>
            </InfoPageLayout>
        </PublicShell>
    );
}
