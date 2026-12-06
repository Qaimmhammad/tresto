import type { ReactNode } from "react";
import { PLATFORM_NAME } from "@/lib/brand";
import Link from "next/link";
import { redirect } from "next/navigation";
import { LogOut, MapPinned, ShieldCheck, Store } from "lucide-react";
import { getPlatformMe } from "@/api/platform-admin/platform-admin";
import { platformLogoutAction } from "../actions";

export const metadata = {
    title: "إدارة المنصة",
    robots: { index: false, follow: false },
};

/**
 * Every page in this group requires a valid platform-admin session.
 * The backend enforces the same rule on every /api/platform-admin route.
 */
export default async function PlatformAdminLayout({ children }: { children: ReactNode }) {
    const me = await getPlatformMe().catch(() => null);

    if (!me) {
        redirect("/platform-admin/login");
    }

    return (
        <div className="min-h-screen bg-gray-50" dir="rtl">
            <header className="sticky top-0 z-40 border-b bg-white/95 ">
                <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4">
                    <div className="flex items-center gap-4">
                        <Link href="/platform-admin" className="flex items-center gap-2">
                            <ShieldCheck className="size-6 text-primary" />
                            <span className="hidden text-lg font-semibold sm:inline">إدارة منصة {PLATFORM_NAME}</span>
                        </Link>
                        <nav className="flex items-center gap-1 text-sm">
                            <Link href="/platform-admin" className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-gray-700 hover:bg-gray-100">
                                <Store className="size-4" /> المطاعم
                            </Link>
                            <Link href="/platform-admin/delivery-areas" className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-gray-700 hover:bg-gray-100">
                                <MapPinned className="size-4" /> مناطق التوصيل
                            </Link>
                        </nav>
                    </div>

                    <div className="flex items-center gap-3">
                        <span className="hidden text-sm text-gray-600 sm:inline">
                            {me.user.name}
                        </span>
                        <form action={platformLogoutAction}>
                            <button
                                type="submit"
                                className="flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm text-gray-700 transition hover:bg-gray-100"
                            >
                                <LogOut className="size-4" />
                                تسجيل الخروج
                            </button>
                        </form>
                    </div>
                </div>
            </header>

            <main className="mx-auto max-w-7xl px-4 py-6">{children}</main>
        </div>
    );
}
