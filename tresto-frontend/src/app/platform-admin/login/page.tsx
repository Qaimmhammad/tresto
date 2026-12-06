import { redirect } from "next/navigation";
import { PLATFORM_NAME } from "@/lib/brand";
import { getPlatformMe } from "@/api/platform-admin/platform-admin";
import PlatformLoginForm from "./login-form";

export const metadata = {
    title: "دخول إدارة المنصة",
    robots: { index: false, follow: false },
};

export default async function PlatformLoginPage() {
    const me = await getPlatformMe().catch(() => null);

    if (me) {
        redirect("/platform-admin");
    }

    return (
        <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4 py-12" dir="rtl">
            <div className="w-full max-w-md">
                <div className="mb-8 text-center">
                    <p className="text-sm font-semibold text-primary">{PLATFORM_NAME}</p>
                    <h1 className="mt-1 text-3xl font-semibold">إدارة المنصة</h1>
                    <p className="mt-2 text-gray-600">هذه الصفحة مخصصة لمشرفي المنصة فقط.</p>
                </div>

                <div className="rounded-2xl border bg-white p-6 sm:p-8">
                    <PlatformLoginForm />
                </div>
            </div>
        </div>
    );
}
