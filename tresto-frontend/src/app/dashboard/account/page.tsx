import { redirect } from "next/navigation";
import { getCurrentUser } from "@/app/api/auth/user";
import { AdminPage, AdminPageHeader } from "@/components/admin/admin-page";
import { ROLE_LABELS } from "@/components/admin/admin-nav";
import AccountForm from "./account-form";

/** Every staff member's own account: name, username, contact details, password and signing out. */
export default async function AccountPage() {
    const current = await getCurrentUser();

    if (!current) {
        redirect("/login");
    }

    // GET /user returns the raw column names.
    const user = current.user as typeof current.user & { user_name?: string };

    return (
        <AdminPage>
            <AdminPageHeader title="حسابي" description="بيانات الدخول الخاصة بك. لا تؤثر على حسابات الموظفين الآخرين." />
            <AccountForm
                initial={{
                    name: user.name,
                    userName: user.user_name ?? "",
                    email: user.email ?? "",
                    phone: user.phone ?? "",
                    roleLabel: ROLE_LABELS[user.role] ?? user.role,
                    branchName: user.branch?.name ?? null,
                    restaurantName: current.restaurant?.name ?? null,
                }}
            />
        </AdminPage>
    );
}
