import type { UserRole } from "@/models/user-model";

export type AdminNavIcon =
    | "dashboard"
    | "orders"
    | "meals"
    | "offers"
    | "branches"
    | "delivery"
    | "tables"
    | "employees"
    | "appearance"
    | "subscription";

export type AdminNavItem = { href: string; label: string; icon: AdminNavIcon; exact?: boolean };

/** Sidebar entries per role, in the order the identity guide lists them. */
export function getAdminNavItems(role: UserRole | undefined, allowsTables: boolean): AdminNavItem[] {
    if (role === "employee") {
        return [{ href: "/employee-dashboard", label: "الطلبات", icon: "orders" }];
    }

    if (role === "branch_manager") {
        return [
            { href: "/manager-dashboard", label: "لوحة التحكم", icon: "dashboard", exact: true },
            { href: "/employee-dashboard", label: "الطلبات", icon: "orders" },
            { href: "/dashboard/meals", label: "الوجبات", icon: "meals" },
            ...(allowsTables ? [{ href: "/dashboard/tables", label: "الطاولات", icon: "tables" as const }] : []),
        ];
    }

    return [
        { href: "/dashboard", label: "لوحة التحكم", icon: "dashboard", exact: true },
        { href: "/dashboard/orders", label: "الطلبات", icon: "orders" },
        { href: "/dashboard/meals", label: "الوجبات", icon: "meals" },
        { href: "/dashboard/offers", label: "العروض", icon: "offers" },
        { href: "/dashboard/branches", label: "الفروع", icon: "branches" },
        { href: "/dashboard/delivery-areas", label: "مناطق التوصيل", icon: "delivery" },
        ...(allowsTables ? [{ href: "/dashboard/tables", label: "الطاولات", icon: "tables" as const }] : []),
        { href: "/dashboard/employees", label: "الموظفون", icon: "employees" },
        { href: "/dashboard/appearance", label: "مظهر المطعم", icon: "appearance" },
        { href: "/dashboard/subscription", label: "الاشتراك", icon: "subscription" },
    ];
}

/** Reached from the user block at the bottom of the sidebar, for every role. */
export const ACCOUNT_NAV_ITEM: AdminNavItem = { href: "/dashboard/account", label: "حسابي", icon: "dashboard" };

export const ROLE_LABELS: Record<UserRole, string> = {
    admin: "مدير المطعم",
    branch_manager: "مدير الفرع",
    employee: "موظف",
};
