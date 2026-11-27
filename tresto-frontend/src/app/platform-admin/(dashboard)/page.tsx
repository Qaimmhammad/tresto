import Link from "next/link";
import { Plus } from "lucide-react";
import {
    getPlatformRestaurants,
    getPlatformStats,
    type RestaurantListFilters,
} from "@/api/platform-admin/platform-admin";
import { BUSINESS_TYPES, type BusinessType } from "@/models/business-type";
import {
    RESTAURANT_STATUSES,
    SUBSCRIPTION_TYPES,
    type RestaurantStatus,
    type SubscriptionType,
} from "@/models/restaurant-account";
import { formatCount, formatIqdAmount, statusLabel, subscriptionLabel } from "../platform-helpers";
import RestaurantsTable from "./restaurants-table";

const SORTS = ["created_at", "name", "orders_count", "revenue", "last_order_at"] as const;

function pick<T extends string>(value: string | string[] | undefined, allowed: readonly T[]): T | undefined {
    return typeof value === "string" && (allowed as readonly string[]).includes(value) ? (value as T) : undefined;
}

export default async function PlatformOverviewPage({
    searchParams,
}: {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
    const params = await searchParams;

    const filters: RestaurantListFilters = {
        search: typeof params.search === "string" ? params.search : undefined,
        status: pick<RestaurantStatus>(params.status, RESTAURANT_STATUSES),
        subscription_type: pick<SubscriptionType>(params.subscription_type, SUBSCRIPTION_TYPES),
        business_type: pick<BusinessType>(params.business_type, BUSINESS_TYPES),
        sort: pick(params.sort, SORTS),
        direction: pick(params.direction, ["asc", "desc"] as const),
        page: Number(params.page) > 0 ? Number(params.page) : undefined,
    };

    const [stats, restaurants] = await Promise.all([
        getPlatformStats().catch(() => null),
        getPlatformRestaurants(filters).catch(() => null),
    ]);

    return (
        <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-2xl font-bold">نظرة عامة</h1>
                    <p className="text-sm text-gray-600">جميع المطاعم المسجلة على المنصة.</p>
                </div>

                <Link
                    href="/platform-admin/restaurants/new"
                    className="flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
                >
                    <Plus className="size-4" />
                    إضافة مطعم
                </Link>
            </div>

            {stats ? (
                <>
                    <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
                        <StatCard label="إجمالي المطاعم" value={formatCount(stats.restaurants_count)} hint={`${formatCount(stats.new_restaurants_last_30_days)} جديد خلال 30 يوماً`} />
                        <StatCard label="الطلبات اليوم" value={formatCount(stats.orders_today)} hint={`${formatCount(stats.orders_last_30_days)} خلال 30 يوماً`} />
                        <StatCard label="إجمالي المبيعات" value={formatIqdAmount(stats.revenue_total)} hint={`${formatIqdAmount(stats.revenue_last_30_days)} خلال 30 يوماً`} />
                        <StatCard label="الموظفون" value={formatCount(stats.staff_count)} hint={`${formatCount(stats.temporarily_closed_count)} مطعم مغلق مؤقتاً`} />
                    </section>

                    <section className="grid gap-3 md:grid-cols-2">
                        <BreakdownCard
                            title="حسب الحالة"
                            items={RESTAURANT_STATUSES.map((status) => ({
                                label: statusLabel(status).ar,
                                className: statusLabel(status).className,
                                value: stats.restaurants_by_status[status] ?? 0,
                            }))}
                        />
                        <BreakdownCard
                            title="حسب الباقة"
                            items={SUBSCRIPTION_TYPES.map((type) => ({
                                label: subscriptionLabel(type).ar,
                                className: subscriptionLabel(type).className,
                                value: stats.restaurants_by_subscription_type[type] ?? 0,
                            }))}
                        />
                    </section>
                </>
            ) : (
                <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">تعذر تحميل الإحصائيات.</p>
            )}

            {restaurants ? (
                <RestaurantsTable restaurants={restaurants} filters={filters} />
            ) : (
                <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">تعذر تحميل قائمة المطاعم.</p>
            )}
        </div>
    );
}

function StatCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
    return (
        <div className="rounded-2xl border bg-white p-4 shadow-sm">
            <p className="text-sm text-gray-500">{label}</p>
            <p className="mt-1 text-2xl font-bold">{value}</p>
            {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
        </div>
    );
}

function BreakdownCard({
    title,
    items,
}: {
    title: string;
    items: { label: string; className: string; value: number }[];
}) {
    return (
        <div className="rounded-2xl border bg-white p-4 shadow-sm">
            <p className="mb-3 font-semibold">{title}</p>
            <div className="flex flex-wrap gap-2">
                {items.map((item) => (
                    <span key={item.label} className={`rounded-full px-3 py-1 text-sm font-medium ${item.className}`}>
                        {item.label}: {formatCount(item.value)}
                    </span>
                ))}
            </div>
        </div>
    );
}
