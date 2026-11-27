import { redirect } from "next/navigation";
import { getPlatformMe } from "@/api/platform-admin/platform-admin";
import PlatformLoginForm from "./login-form";

export const metadata = {
    title: "دخول إدارة المنصة | Tresto",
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
                    <p className="text-sm font-semibold text-primary">Tresto</p>
                    <h1 className="mt-1 text-3xl font-bold">إدارة المنصة</h1>
                    <p className="mt-2 text-gray-600">هذه الصفحة مخصصة لمشرفي المنصة فقط.</p>
                </div>

                <div className="rounded-2xl border bg-white p-6 shadow-sm sm:p-8">
                    <PlatformLoginForm />
                </div>
            </div>
        </div>
    );
}
