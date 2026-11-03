
import type { Metadata } from "next";
import { MessageCircle, CreditCard, Headset, Clock } from "lucide-react";

export const metadata: Metadata = {
    title: "اتصل بنا | Tresto",
    description: "تواصل مع فريق Tresto للاستفسارات والاشتراكات والدعم الفني.",
};

export default function ContactPage() {
    const number = "9647878418574";
    const whatsapp = `https://wa.me/${number.replace(/\D/g, "")}?text=${encodeURIComponent("مرحباً، أرغب بالاستفسار عن خدمات Tresto.")}`;

    return (
        <main dir="rtl" className="min-h-screen bg-[#FDFCFE] px-6 py-20 text-gray-900">
            <div className="mx-auto max-w-5xl">
                <div className="text-center">
                    <span className="font-bold text-[#B42318]">نحن هنا لمساعدتك</span>
                    <h1 className="mt-4 text-4xl font-extrabold">تواصل معنا</h1>
                    <p className="mx-auto mt-5 max-w-2xl leading-8 text-gray-500">
                        لديك استفسار أو ترغب بالاشتراك في Tresto؟
                        تواصل مع فريقنا عبر WhatsApp وسنكون سعداء بمساعدتك.
                    </p>
                </div>

                <div className="mt-14 rounded-3xl border bg-white p-9 text-center shadow-sm">
                    <MessageCircle size={42} className="mx-auto text-green-600" />
                    <h2 className="mt-5 text-2xl font-bold">تواصل عبر WhatsApp</h2>
                    <p className="mx-auto mt-4 max-w-xl leading-8 text-gray-500">
                        يمكنك التواصل معنا للاستفسار عن الباقات أو طلب
                        الاشتراك أو الحصول على الدعم الفني.
                        أرسل رسالتك وسيقوم الفريق بمساعدتك.
                    </p>

                    <a
                        href={whatsapp}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-8 inline-flex items-center gap-3 rounded-xl bg-green-600 px-8 py-4 font-bold text-white transition hover:bg-green-700"
                    >
                        <MessageCircle size={20} />
                        تحدث معنا الآن
                    </a>

                    <div className="mx-auto mt-8 flex max-w-xl items-start gap-3 rounded-2xl bg-gray-50 p-5 text-right">
                        <Clock className="mt-1 shrink-0 text-[#B42318]" />
                        <div>
                            <h3 className="font-bold">أفضل أوقات التواصل</h3>
                            <p className="mt-2 text-sm leading-7 text-gray-500">
                                ننصح بالتواصل من الساعة 10 صباحاً حتى
                                6 مساءً، بتوقيت العراق، للحصول على
                                استجابة أسرع خلال أيام العمل.
                            </p>
                        </div>
                    </div>
                </div>

                <h2 className="mt-20 text-center text-2xl font-bold">كيف تشترك في Tresto؟</h2>

                <div className="mt-8 grid gap-6 md:grid-cols-3">
                    <div className="rounded-2xl border bg-white p-7">
                        <MessageCircle size={30} className="text-[#B42318]" />
                        <h3 className="mt-5 font-bold">1. تواصل مع المبيعات</h3>
                        <p className="mt-3 text-sm leading-8 text-gray-500">
                            اختر الباقة المناسبة وتواصل مع فريق المبيعات
                            عبر WhatsApp لإكمال إجراءات الاشتراك.
                        </p>
                    </div>

                    <div className="rounded-2xl border bg-white p-7">
                        <CreditCard size={30} className="text-[#B42318]" />
                        <h3 className="mt-5 font-bold">2. أكمل الدفع</h3>
                        <p className="mt-3 text-sm leading-8 text-gray-500">
                            ادفع قيمة الاشتراك باستخدام بطاقة Visa
                            أو Mastercard عبر وسيلة الدفع المعتمدة.
                        </p>
                    </div>

                    <div className="rounded-2xl border bg-white p-7">
                        <Headset size={30} className="text-[#B42318]" />
                        <h3 className="mt-5 font-bold">3. تفعيل الحساب</h3>
                        <p className="mt-3 text-sm leading-8 text-gray-500">
                            بعد تأكيد الدفع، يقوم فريق دعم العملاء
                            بتفعيل حسابك مباشرة لتبدأ باستخدام المنصة.
                        </p>
                    </div>
                </div>

                <div className="mt-12 rounded-3xl bg-red-50 p-8">
                    <h2 className="text-xl font-bold">ملاحظة حول الاشتراك</h2>
                    <p className="mt-4 leading-8 text-gray-600">
                        يتم الاشتراك حصرياً من خلال التواصل مع فريق
                        المبيعات عبر WhatsApp وإتمام الدفع باستخدام
                        Visa أو Mastercard. بعد تأكيد الدفع، يقوم
                        فريق دعم العملاء بتفعيل الحساب فوراً.
                    </p>
                    <a href="/pricing" className="mt-5 inline-block font-bold text-[#B42318] underline">
                        استعرض الأسعار والباقات
                    </a>
                </div>
            </div>
        </main>
    );
}
