
import type { Metadata } from "next";

export const metadata: Metadata = {
    title: "سياسة الخصوصية | Tresto",
    description: "سياسة الخصوصية وحماية بيانات مستخدمي Tresto.",
};

export default function PrivacyPage() {
    const sections = [
        ["المعلومات التي نجمعها", "قد نجمع معلومات الحساب، واسم المطعم، ومعلومات التواصل، وقوائم الطعام، والطلبات، والمعلومات التقنية اللازمة لتشغيل المنصة."],
        ["استخدام المعلومات", "نستخدم البيانات لتشغيل الخدمات وإدارة الحسابات والطلبات وتقديم الدعم الفني وتحسين تجربة المستخدم."],
        ["حماية البيانات", "نتخذ إجراءات تقنية وتنظيمية مناسبة لحماية بيانات المستخدمين من الوصول غير المصرح به أو التعديل أو الفقدان."],
        ["مشاركة المعلومات", "لا نبيع البيانات الشخصية للمستخدمين. وقد نشارك المعلومات عند الضرورة لتشغيل الخدمة أو الامتثال للمتطلبات القانونية."],
        ["بيانات الدفع", "تتم الاشتراكات من خلال فريق المبيعات ووسائل الدفع المعتمدة. لا ترسل أرقام البطاقات أو رموز الأمان عبر محادثات الدعم."],
        ["ملفات تعريف الارتباط", "قد نستخدم ملفات تعريف الارتباط للحفاظ على جلسات تسجيل الدخول وتحسين تجربة استخدام المنصة."],
        ["حقوق المستخدم", "يمكنك التواصل معنا لطلب تحديث معلومات حسابك أو الاستفسار عن بياناتك أو طلب حذف حسابك وفق الالتزامات القانونية."],
        ["تحديث السياسة", "قد نقوم بتحديث سياسة الخصوصية عند تطوير خدماتنا، وسيتم نشر التعديلات على هذه الصفحة."],
    ];

    return (
        <main dir="rtl" className="min-h-screen bg-[#FDFCFE] px-6 py-20 text-gray-900">
            <div className="mx-auto max-w-4xl">
                <span className="font-bold text-[#B42318]">الخصوصية والأمان</span>
                <h1 className="mt-4 text-4xl font-extrabold">سياسة الخصوصية</h1>
                <p className="mt-5 leading-8 text-gray-500">
                    نحترم خصوصيتك ونعمل على حماية معلوماتك وبياناتك أثناء استخدام منصة Tresto.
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

                <p className="mt-10 leading-8 text-gray-500">
                    للاستفسارات المتعلقة بالخصوصية، يمكنك التواصل معنا من خلال{" "}
                    <a href="/contact" className="font-bold text-[#B42318] underline">صفحة اتصل بنا</a>.
                </p>
            </div>
        </main>
    );
}
