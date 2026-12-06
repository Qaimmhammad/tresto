"use client";

import { callAction } from "@/helpers/action-result";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { platformLoginAction } from "../actions";
import { inputClassName } from "../platform-helpers";

export default function PlatformLoginForm() {
    const router = useRouter();
    const [userName, setUserName] = useState("");
    const [password, setPassword] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(false);

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setIsLoading(true);
        setError(null);

        const result = await callAction(() => platformLoginAction(userName.trim(), password));

        if (!result.success) {
            setError(result.message);
            setIsLoading(false);
            return;
        }

        router.replace("/platform-admin");
        router.refresh();
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-2">
                <label htmlFor="platform-user-name" className="block font-semibold">
                    اسم المستخدم
                </label>
                <input
                    id="platform-user-name"
                    autoComplete="username"
                    value={userName}
                    onChange={(event) => setUserName(event.target.value)}
                    className={inputClassName}
                    dir="ltr"
                    required
                />
            </div>

            <div className="space-y-2">
                <label htmlFor="platform-password" className="block font-semibold">
                    كلمة المرور
                </label>
                <input
                    id="platform-password"
                    type="password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    className={inputClassName}
                    dir="ltr"
                    required
                />
            </div>

            {error && <p className="text-sm text-red-600">{error}</p>}

            <button
                type="submit"
                disabled={isLoading}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-[10px] bg-primary px-4 font-semibold text-primary-foreground transition hover:bg-[#9a1e14] disabled:opacity-50"
            >
                {isLoading && <Loader2 className="size-4 animate-spin" />}
                {isLoading ? "جارٍ تسجيل الدخول..." : "تسجيل الدخول"}
            </button>
        </form>
    );
}
