"use client";

import { useState } from "react";
import Link from "next/link";
import { CircleCheck, LoaderCircle } from "lucide-react";
import AuthLayout, { authInputClass, authLabelClass } from "@/components/public/auth-layout";
import { callAction } from "@/helpers/action-result";
import { resetPasswordAction } from "../forgot-password/actions";

export default function ResetPasswordForm({ token, email }: { token: string; email: string }) {
    const [password, setPassword] = useState("");
    const [confirmation, setConfirmation] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [done, setDone] = useState(false);

    if (!token || !email) {
        return (
            <AuthLayout title="رابط غير مكتمل" description="افتح الرابط كما وصلك في البريد الإلكتروني، أو اطلب رابطاً جديداً.">
                <Link
                    href="/forgot-password"
                    className="flex h-[52px] w-full items-center justify-center rounded-[10px] bg-ui-accent text-[15px] font-semibold text-white hover:bg-[#9a1e14]"
                >
                    طلب رابط جديد
                </Link>
            </AuthLayout>
        );
    }

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (password.length < 8) {
            setError("كلمة المرور يجب أن تكون 8 أحرف على الأقل.");
            return;
        }

        if (password !== confirmation) {
            setError("تأكيد كلمة المرور لا يطابق كلمة المرور الجديدة.");
            return;
        }

        setLoading(true);
        setError("");

        const result = await callAction(() =>
            resetPasswordAction({ email, token, password, password_confirmation: confirmation }),
        );

        setLoading(false);

        if (!result.success) {
            setError(result.message);
            return;
        }

        setDone(true);
    }

    if (done) {
        return (
            <AuthLayout title="تم تغيير كلمة المرور" description="سجّل الدخول الآن بكلمة المرور الجديدة. تم تسجيل خروجك من كل الأجهزة الأخرى.">
                <CircleCheck className="mb-6 size-10 text-ui-positive" strokeWidth={1.7} />
                <Link
                    href="/login"
                    className="flex h-[52px] w-full items-center justify-center rounded-[10px] bg-ui-accent text-[15px] font-semibold text-white hover:bg-[#9a1e14]"
                >
                    تسجيل الدخول
                </Link>
            </AuthLayout>
        );
    }

    return (
        <AuthLayout title="اختر كلمة مرور جديدة" description="اكتب كلمة مرور جديدة لحسابك، 8 أحرف على الأقل.">
            <form onSubmit={handleSubmit} noValidate className="space-y-[22px]">
                <p className="text-sm text-ui-muted">
                    الحساب: <bdi dir="ltr">{email}</bdi>
                </p>
                <div>
                    <label htmlFor="new-password" className={authLabelClass}>كلمة المرور الجديدة</label>
                    <input
                        id="new-password"
                        type="password"
                        dir="ltr"
                        autoComplete="new-password"
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                        className={`${authInputClass} text-left`}
                    />
                </div>
                <div>
                    <label htmlFor="confirm-password" className={authLabelClass}>تأكيد كلمة المرور</label>
                    <input
                        id="confirm-password"
                        type="password"
                        dir="ltr"
                        autoComplete="new-password"
                        value={confirmation}
                        onChange={(event) => setConfirmation(event.target.value)}
                        className={`${authInputClass} text-left`}
                    />
                </div>

                {error && (
                    <div role="alert" className="rounded-[10px] border border-red-200 bg-ui-context-bg px-4 py-3 text-sm text-ui-accent">
                        {error}
                        {error.includes("رابطاً جديداً") && (
                            <Link href="/forgot-password" className="mt-2 block font-semibold underline">
                                طلب رابط جديد
                            </Link>
                        )}
                    </div>
                )}

                <button
                    type="submit"
                    disabled={loading}
                    aria-busy={loading}
                    className="flex h-[52px] w-full items-center justify-center gap-2 rounded-[10px] bg-ui-accent px-4 text-[15px] font-semibold text-white transition hover:bg-[#9a1e14] disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {loading && <LoaderCircle className="size-5 animate-spin" />}
                    حفظ كلمة المرور
                </button>
            </form>
        </AuthLayout>
    );
}
