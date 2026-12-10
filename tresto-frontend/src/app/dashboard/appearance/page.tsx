import Link from "next/link";
import { redirect } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { getCurrentUser } from "@/app/api/auth/user";
import { AdminPage, AdminPageHeader } from "@/components/admin/admin-page";
import { getAdminNavItems } from "@/components/admin/admin-nav";
import { getAppearanceAction } from "./actions";
import AppearanceForm from "./appearance-form";

export default async function AppearancePage() {
    const current = await getCurrentUser();

    if (!current) {
        redirect("/login");
    }

    if (current.user.role !== "admin") {
        // Back to the user's own home page (orders for employees, overview for branch managers).
        redirect(getAdminNavItems(current.user.role, false)[0]?.href ?? "/login");
    }

    let data;
    try {
        data = await getAppearanceAction();
    } catch {
        data = null;
    }

    return (
        <AdminPage>
            <AdminPageHeader
                title="مظهر المطعم"
                description="الاسم والشعار والنصوص والألوان التي يراها زبائنك في صفحة المطعم."
                actions={
                    data && (
                        <Link
                            href={`/r/${data.restaurant.slug}`}
                            target="_blank"
                            className="inline-flex h-[42px] items-center gap-2 rounded-[10px] border border-ui-line bg-white px-4 text-sm font-semibold text-ui-ink transition hover:border-ui-accent hover:text-ui-accent"
                        >
                            <ExternalLink className="size-[18px]" strokeWidth={1.7} />
                            عرض صفحة المطعم
                        </Link>
                    )
                }
            />

            {data ? (
                <AppearanceForm initial={data} />
            ) : (
                <p role="alert" className="rounded-[14px] border border-red-200 bg-ui-context-bg px-5 py-4 text-sm text-ui-accent">
                    تعذر تحميل إعدادات المظهر. حدّث الصفحة وحاول مرة أخرى.
                </p>
            )}
        </AdminPage>
    );
}
