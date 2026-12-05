"use client";

import { useEffect } from "react";
import Link from "next/link";

/**
 * Shown when a page fails to load (e.g. the server could not be reached), instead of
 * Next.js's English error screen. In production the real error is hidden, so the message
 * stays general.
 */
export default function PageError({
    error,
    retry,
}: {
    error: Error & { digest?: string };
    retry: () => void;
}) {
    useEffect(() => {
        console.error(error);
    }, [error]);

    return (
        <main dir="rtl" className="flex min-h-[60vh] items-center justify-center bg-gray-50 px-4 py-16">
            <div role="alert" className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-6 text-center shadow-sm">
                <h1 className="text-xl font-extrabold text-gray-950">تعذر تحميل هذه الصفحة</h1>
                <p className="mt-2 text-sm font-medium text-gray-600">
                    حدثت مشكلة مؤقتة أثناء تحميل الصفحة. تحقق من اتصالك بالإنترنت ثم حاول مرة أخرى.
                    إذا تكررت المشكلة تواصل معنا.
                </p>
                {error.digest && (
                    <p className="mt-2 text-xs text-gray-400" dir="ltr">
                        {error.digest}
                    </p>
                )}
                <div className="mt-5 flex justify-center gap-2">
                    <button
                        type="button"
                        onClick={() => retry()}
                        className="rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-white"
                    >
                        حاول مرة أخرى
                    </button>
                    <Link
                        href="/"
                        className="rounded-xl border border-gray-300 px-5 py-2.5 text-sm font-bold text-gray-800"
                    >
                        الصفحة الرئيسية
                    </Link>
                </div>
            </div>
        </main>
    );
}
