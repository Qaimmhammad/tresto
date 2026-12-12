import serverFetch from "../server-client";
import DashboardSummary, { MostOrderedItem } from "@/models/dashboard-summary-model";

/** Raw `GET /dashboard/summary` payload: today's count is `ordersCountToday`, items are grouped rows. */
type ApiSalesPeriod = { revenue?: number | string; orders?: number | string };

type ApiDashboardSummary = Omit<DashboardSummary, "ordersTodayCount" | "mostOrderedItems" | "sales"> & {
    sales?: {
        today?: ApiSalesPeriod;
        week?: ApiSalesPeriod;
        month?: ApiSalesPeriod;
        average_order_value?: number | string;
    } | null;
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

    const period = (raw?: ApiSalesPeriod) => ({
        revenue: Number(raw?.revenue ?? 0),
        orders: Number(raw?.orders ?? 0),
    });

    return {
        sales: raw.sales
            ? {
                  today: period(raw.sales.today),
                  week: period(raw.sales.week),
                  month: period(raw.sales.month),
                  averageOrderValue: Number(raw.sales.average_order_value ?? 0),
              }
            : null,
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
