import serverFetch from "../server-client";
import DashboardSummary, { MostOrderedItem } from "@/models/dashboard-summary-model";

/** Raw `GET /dashboard/summary` payload: today's count is `ordersCountToday`, items are grouped rows. */
type ApiDashboardSummary = Omit<DashboardSummary, "ordersTodayCount" | "mostOrderedItems"> & {
    ordersCountToday?: number;
    ordersTodayCount?: number;
    mostOrderedItems?: Array<
        Partial<MostOrderedItem> & {
            meal_id?: string;
            orders_count?: number | string;
            meal?: { id?: string; name?: string } | null;
        }
    >;
};

export default async function getSummary(): Promise<DashboardSummary> {
    const raw = await serverFetch<ApiDashboardSummary>("/dashboard/summary");

    return {
        mealsCount: Number(raw.mealsCount ?? 0),
        ordersCount: Number(raw.ordersCount ?? 0),
        tablesCount: Number(raw.tablesCount ?? 0),
        branchesCount: Number(raw.branchesCount ?? 0),
        employeesCount: Number(raw.employeesCount ?? 0),
        ordersTodayCount: Number(raw.ordersCountToday ?? raw.ordersTodayCount ?? 0),
        mostOrderedItems: (raw.mostOrderedItems ?? []).map((item) => ({
            id: String(item.id ?? item.meal_id ?? item.meal?.id ?? ""),
            name: item.name ?? item.meal?.name ?? "وجبة",
            ordersCount: Number(item.ordersCount ?? item.orders_count ?? 0),
        })),
    };
}
