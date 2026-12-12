import type { Metadata } from "next";
import ResetPasswordForm from "./reset-password-form";

export const metadata: Metadata = { title: "اختيار كلمة مرور جديدة" };

/** Opened from the link in the reset email: /reset-password?token=...&email=... */
export default async function ResetPasswordPage({
    searchParams,
}: {
    searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
    const params = await searchParams;
    const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) ?? "";

    return <ResetPasswordForm token={first(params.token)} email={first(params.email)} />;
}
