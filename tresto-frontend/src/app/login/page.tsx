"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { LoaderCircle } from "lucide-react";
import AuthLayout, { authInputClass, authLabelClass } from "@/components/public/auth-layout";
import { getCurrentUser } from "../api/auth/user";
import getUserAction from "./actions";

export default function LoginPage() {
    const router = useRouter();

    const [userName, setUserName] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    async function handleSubmit(
        event: React.FormEvent<HTMLFormElement>
    ) {
        event.preventDefault();

        setLoading(true);
        setError("");

        try {
            const response = await fetch("/api/auth/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    userName,
                    password,
                }),
            });

            const data = await response.json().catch(() => null);

            if (!response.ok) {
                setError(
                    typeof data?.message === "string"
                        ? data.message
                        : "تعذر تسجيل الدخول. حاول مرة أخرى."
                );
                return;
            }

            const user = await getUserAction();
            if (!user) {
                setError("تعذر تحميل بيانات حسابك بعد تسجيل الدخول. حدّث الصفحة وحاول مرة أخرى.");
                return;
            }
            const role = user.user.role;
            if (role === "admin") {
                router.push("/dashboard");
            } else if (role === "employee") {
                router.push("employee-dashboard");
            } else if (role === "branch_manager") {
                router.push("manager-dashboard");
            }


        } catch {
            // The request never reached the server.
            setError("تعذر الاتصال بالخادم. تحقق من اتصالك بالإنترنت وحاول مرة أخرى.");
        } finally {
            setLoading(false);
        }
    }

    return (
        <AuthLayout title="مرحبًا بعودتك" description="سجّل الدخول لإدارة مطعمك">
            <form onSubmit={handleSubmit} className="space-y-[22px]" noValidate={false}>
                <div>
                    <label htmlFor="username" className={authLabelClass}>
                        اسم المستخدم
                    </label>
                    <input
                        id="username"
                        type="text"
                        autoComplete="username"
                        value={userName}
                        onChange={(e) => setUserName(e.target.value)}
                        placeholder="أدخل اسم المستخدم"
                        className={authInputClass}
                        aria-invalid={Boolean(error) || undefined}
                        aria-describedby={error ? "login-error" : undefined}
                        required
                    />
                </div>

                <div>
                    <div className="mb-2 flex items-center justify-between gap-3">
                        <label htmlFor="password" className="block text-sm font-semibold text-ui-ink">
                            كلمة المرور
                        </label>
                        <Link href="/forgot-password" className="text-sm font-semibold text-ui-accent underline-offset-4 hover:underline">
                            نسيت كلمة المرور؟
                        </Link>
                    </div>
                    <input
                        id="password"
                        type="password"
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="أدخل كلمة المرور"
                        className={authInputClass}
                        aria-invalid={Boolean(error) || undefined}
                        aria-describedby={error ? "login-error" : undefined}
                        required
                    />
                </div>

                {error && (
                    <p id="login-error" role="alert" className="rounded-[10px] border border-red-200 bg-ui-context-bg px-4 py-3 text-sm text-ui-accent">
                        {error}
                    </p>
                )}

                <button
                    type="submit"
                    disabled={loading}
                    aria-busy={loading}
                    className="flex h-[52px] w-full items-center justify-center gap-2 rounded-[10px] bg-ui-accent px-4 text-[15px] font-semibold text-white transition hover:cursor-pointer hover:bg-[#9a1e14] disabled:cursor-not-allowed disabled:opacity-60"
                >
                    {loading && <LoaderCircle className="size-5 animate-spin" />}
                    {loading ? "جارٍ تسجيل الدخول..." : "تسجيل الدخول"}
                </button>
            </form>

            <p className="mt-8 text-center text-[15px] text-ui-muted">
                ليس لديك حساب؟{" "}
                <Link href="/restaurant-registration" className="font-semibold text-ui-accent underline-offset-4 hover:underline">
                    سجّل مطعمك
                </Link>
            </p>
        </AuthLayout>
    );
}
