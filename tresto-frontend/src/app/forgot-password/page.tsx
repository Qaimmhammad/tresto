"use client";

import { useState } from "react";
import Link from "next/link";
import { LoaderCircle, MailCheck, MessageCircle } from "lucide-react";
import AuthLayout, { authInputClass, authLabelClass } from "@/components/public/auth-layout";
import { buildWhatsAppLink, WHATSAPP_NUMBER } from "@/helpers/whatsapp";
import { callAction } from "@/helpers/action-result";
import { requestPasswordResetAction } from "./actions";

const SUPPORT_LINK = buildWhatsAppLink("مرحباً، نسيت كلمة المرور لحساب مطعمي ولا يوجد بريد إلكتروني على الحساب. اسم المستخدم: ");

export default function ForgotPasswordPage() {
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [sentTo, setSentTo] = useState<string | null>(null);

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();

        const trimmed = email.trim();

        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
            setError("اكتب البريد الإلكتروني بالشكل name@example.com.");
            return;
        }

        setLoading(true);
        setError("");

        const result = await callAction(() => requestPasswordResetAction(trimmed));

        setLoading(false);

        if (!result.success) {
            setError(result.message);
            return;
        }

        setSentTo(trimmed);
    }

    return (
        <AuthLayout title="نسيت كلمة المرور؟" description="اكتب البريد الإلكتروني المحفوظ في حسابك، وسنرسل لك رابطاً لاختيار كلمة مرور جديدة.">
            {sentTo ? (
                <div role="status" className="rounded-[14px] border border-ui-line bg-white p-5">
                    <MailCheck className="size-8 text-ui-positive" strokeWidth={1.7} />
                    <p className="mt-3 font-semibold">تحقق من بريدك الإلكتروني</p>
                    <p className="mt-1 text-sm leading-relaxed text-ui-muted">
                        إذا كان <bdi dir="ltr">{sentTo}</bdi> محفوظاً في حساب، فستصلك رسالة فيها رابط إعادة التعيين خلال دقائق.
                        الرابط صالح لمدة ساعة. لا تنسَ مجلد الرسائل غير المرغوب فيها (Spam).
                    </p>
                    <button
                        type="button"
                        onClick={() => setSentTo(null)}
                        className="mt-4 text-sm font-semibold text-ui-accent underline-offset-4 hover:underline"
                    >
                        لم تصلك الرسالة؟ أرسلها مرة أخرى
                    </button>
                </div>
            ) : (
                <form onSubmit={handleSubmit} noValidate className="space-y-[22px]">
                    <div>
                        <label htmlFor="email" className={authLabelClass}>البريد الإلكتروني</label>
                        <input
                            id="email"
                            type="email"
                            dir="ltr"
                            autoComplete="email"
                            value={email}
                            onChange={(event) => setEmail(event.target.value)}
                            placeholder="name@example.com"
                            className={`${authInputClass} text-left`}
                            aria-invalid={Boolean(error) || undefined}
                            aria-describedby={error ? "forgot-error" : undefined}
                        />
                    </div>

                    {error && (
                        <p id="forgot-error" role="alert" className="rounded-[10px] border border-red-200 bg-ui-context-bg px-4 py-3 text-sm text-ui-accent">
                            {error}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        aria-busy={loading}
                        className="flex h-[52px] w-full items-center justify-center gap-2 rounded-[10px] bg-ui-accent px-4 text-[15px] font-semibold text-white transition hover:bg-[#9a1e14] disabled:cursor-not-allowed disabled:opacity-60"
                    >
                        {loading && <LoaderCircle className="size-5 animate-spin" />}
                        إرسال رابط إعادة التعيين
                    </button>
                </form>
            )}

            <div className="mt-8 rounded-[14px] border border-ui-line bg-white p-5 text-sm leading-relaxed">
                <p className="font-semibold">لم تضف بريداً إلكترونياً لحسابك؟</p>
                <p className="mt-1 text-ui-muted">
                    تواصل مع الدعم على واتساب (<bdi dir="ltr">+{WHATSAPP_NUMBER}</bdi>) واذكر اسم المستخدم واسم المطعم، وسنعيد تعيين كلمة المرور لك.
                </p>
                <a
                    href={SUPPORT_LINK}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-flex items-center gap-2 font-semibold text-[#128C7E] hover:underline"
                >
                    <MessageCircle className="size-4" />
                    تواصل مع الدعم عبر واتساب
                </a>
            </div>

            <p className="mt-8 text-center text-[15px] text-ui-muted">
                تذكرت كلمة المرور؟{" "}
                <Link href="/login" className="font-semibold text-ui-accent underline-offset-4 hover:underline">
                    تسجيل الدخول
                </Link>
            </p>
        </AuthLayout>
    );
}
