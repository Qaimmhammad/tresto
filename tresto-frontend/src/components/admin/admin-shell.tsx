import type { ReactNode } from "react";
import { getCurrentUser } from "@/app/api/auth/user";
import AdminFrame from "./admin-sidebar";
import { getAdminNavItems, ROLE_LABELS } from "./admin-nav";

/** Wraps an administration area in the sidebar frame for the signed-in user. */
export default async function AdminShell({ children }: { children: ReactNode }) {
    const current = await getCurrentUser();

    if (!current) {
        return <>{children}</>;
    }

    const role = current.user.role;
    const items = getAdminNavItems(role, current.restaurant?.plan_features?.allows_tables !== false);

    return (
        <AdminFrame
            items={items}
            ordersHref={role === "admin" ? "/dashboard/orders" : "/employee-dashboard"}
            user={{
                name: current.user.name,
                roleLabel: ROLE_LABELS[role] ?? role,
                restaurantName: current.restaurant?.name ?? null,
                branchName: current.user.branch?.name ?? null,
            }}
        >
            {children}
        </AdminFrame>
    );
}
