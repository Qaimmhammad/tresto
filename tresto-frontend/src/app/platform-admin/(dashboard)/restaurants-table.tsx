"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Eye, Search, Trash2 } from "lucide-react";
import type {
    Paginated,
    PlatformRestaurantListItem,
    RestaurantListFilters,
} from "@/api/platform-admin/platform-admin";
import { BUSINESS_TYPES } from "@/models/business-type";
import { RESTAURANT_STATUSES, SUBSCRIPTION_TYPES } from "@/models/restaurant-account";
import {
    availabilityLabel,
    businessTypeLabel,
    formatCount,
    formatDateTime,
    formatIqdAmount,
    inputClassName,
    statusLabel,
    subscriptionLabel,
} from "../platform-helpers";
import DeleteRestaurantDialog from "./delete-restaurant-dialog";
import RestaurantStatusControl from "./restaurant-status-control";
import RestaurantSubscriptionControl from "./restaurant-subscription-control";

const SORT_OPTIONS = [
    { value: "created_at:desc", label: "الأحدث تسجيلاً" },
    { value: "created_at:asc", label: "الأقدم تسجيلاً" },
    { value: "name:asc", label: "الاسم (أ-ي)" },
    { value: "orders_count:desc", label: "الأكثر طلبات" },
    { value: "revenue:desc", label: "الأعلى مبيعات" },
    { value: "last_order_at:desc", label: "آخر نشاط" },
];

type RestaurantsTableProps = {
    restaurants: Paginated<PlatformRestaurantListItem>;
    filters: RestaurantListFilters;
};

export default function RestaurantsTable({ restaurants, filters }: RestaurantsTableProps) {
    const router = useRouter();
    const pathname = usePathname();
    const [search, setSearch] = useState(filters.search ?? "");
    const [restaurantToDelete, setRestaurantToDelete] = useState<PlatformRestaurantListItem | null>(null);

    function applyFilters(changes: Partial<Record<string, string | number | undefined>>) {
        const next = new URLSearchParams();
        const merged: Record<string, string | number | undefined> = { ...filters, page: undefined, ...changes };

        for (const [key, value] of Object.entries(merged)) {
            if (value !== undefined && value !== "") {
                next.set(key, String(value));
            }
        }

        const query = next.toString();
        router.push(query ? `${pathname}?${query}` : pathname);
    }

    const sortValue = `${filters.sort ?? "created_at"}:${filters.direction ?? "desc"}`;

    return (
        <section className="rounded-2xl border bg-white">
            <div className="flex flex-col gap-3 border-b p-4 lg:flex-row lg:items-center">
                <form
                    className="relative flex-1"
                    onSubmit={(event) => {
                        event.preventDefault();
                        applyFilters({ search: search.trim() || undefined });
                    }}
                >
                    <Search className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-gray-400" />
                    <input
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                        placeholder="ابحث بالاسم أو الرابط أو اسم مستخدم المدير ثم اضغط Enter"
                        className={`${inputClassName} pr-9`}
                    />
                </form>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <select
                        aria-label="الحالة"
                        value={filters.status ?? ""}
                        onChange={(event) => applyFilters({ status: event.target.value || undefined })}
                        className={inputClassName}
                    >
                        <option value="">كل الحالات</option>
                        {RESTAURANT_STATUSES.map((status) => (
                            <option key={status} value={status}>
                                {statusLabel(status).ar}
                            </option>
                        ))}
                    </select>

                    <select
                        aria-label="الباقة"
                        value={filters.subscription_type ?? ""}
                        onChange={(event) => applyFilters({ subscription_type: event.target.value || undefined })}
                        className={inputClassName}
                    >
                        <option value="">كل الباقات</option>
                        {SUBSCRIPTION_TYPES.map((type) => (
                            <option key={type} value={type}>
                                {subscriptionLabel(type).ar}
                            </option>
                        ))}
                    </select>

                    <select
                        aria-label="نوع النشاط"
                        value={filters.business_type ?? ""}
                        onChange={(event) => applyFilters({ business_type: event.target.value || undefined })}
                        className={inputClassName}
                    >
                        <option value="">كل الأنشطة</option>
                        {BUSINESS_TYPES.map((type) => (
                            <option key={type} value={type}>
                                {businessTypeLabel(type).ar}
                            </option>
                        ))}
                    </select>

                    <select
                        aria-label="الترتيب"
                        value={sortValue}
                        onChange={(event) => {
                            const [sort, direction] = event.target.value.split(":");
                            applyFilters({ sort, direction });
                        }}
                        className={inputClassName}
                    >
                        {SORT_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                                {option.label}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {restaurants.data.length === 0 ? (
                <p className="p-8 text-center text-gray-500">لا توجد مطاعم مطابقة.</p>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[1100px] text-sm">
                        <thead className="bg-gray-50 text-right text-xs text-gray-500">
                            <tr>
                                <th className="p-3 font-semibold">المطعم</th>
                                <th className="p-3 font-semibold">المدير</th>
                                <th className="p-3 font-semibold">النشاط / الباقة</th>
                                <th className="p-3 font-semibold">الحالة</th>
                                <th className="p-3 font-semibold">التشغيل</th>
                                <th className="p-3 font-semibold">فروع / وجبات / موظفون</th>
                                <th className="p-3 font-semibold">الطلبات / المبيعات</th>
                                <th className="p-3 font-semibold">التسجيل / آخر طلب</th>
                                <th className="p-3 font-semibold">إجراءات</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y">
                            {restaurants.data.map((restaurant) => {
                                const availability = availabilityLabel(restaurant.availability);
                                const admin = restaurant.admins[0];

                                return (
                                    <tr key={restaurant.id} className="align-top hover:bg-gray-50/60">
                                        <td className="p-3">
                                            <div className="flex items-center gap-3">
                                                <div className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gray-100 font-semibold text-primary">
                                                    {restaurant.settings?.logo_url ? (
                                                        // eslint-disable-next-line @next/next/no-img-element
                                                        <img src={restaurant.settings.logo_url} alt="" className="size-full object-contain" />
                                                    ) : (
                                                        restaurant.name.charAt(0)
                                                    )}
                                                </div>
                                                <div>
                                                    <Link href={`/platform-admin/restaurants/${restaurant.id}`} className="font-semibold hover:text-primary">
                                                        {restaurant.name}
                                                    </Link>
                                                    <p className="font-mono text-xs text-gray-500" dir="ltr">
                                                        /r/{restaurant.slug}
                                                    </p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="p-3">
                                            {admin ? (
                                                <>
                                                    <p>{admin.name}</p>
                                                    <p className="font-mono text-xs text-gray-500" dir="ltr">{admin.user_name}</p>
                                                </>
                                            ) : (
                                                <span className="text-gray-400">—</span>
                                            )}
                                        </td>
                                        <td className="space-y-1 p-3">
                                            <p>{businessTypeLabel(restaurant.business_type).ar}</p>
                                            <RestaurantSubscriptionControl
                                                restaurantId={restaurant.id}
                                                restaurantName={restaurant.name}
                                                subscriptionType={restaurant.subscription_type}
                                                expiresAt={restaurant.subscription_expires_at}
                                                compact
                                            />
                                        </td>
                                        <td className="p-3">
                                            <RestaurantStatusControl
                                                restaurantId={restaurant.id}
                                                restaurantName={restaurant.name}
                                                status={restaurant.status}
                                                compact
                                            />
                                        </td>
                                        <td className="p-3">
                                            <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${availability.className}`}>
                                                {availability.label}
                                            </span>
                                        </td>
                                        <td className="p-3 text-gray-700">
                                            <p>
                                                {formatCount(restaurant.branches_count)}
                                                {restaurant.plan_features.branches_limit !== null && <span className="text-gray-400">/{restaurant.plan_features.branches_limit}</span>}
                                                {" · "}
                                                {formatCount(restaurant.meals_count)}
                                                {restaurant.plan_features.meals_limit !== null && <span className="text-gray-400">/{restaurant.plan_features.meals_limit}</span>}
                                                {" · "}
                                                {formatCount(restaurant.staff_count)}
                                            </p>
                                        </td>
                                        <td className="p-3">
                                            <p>{formatCount(restaurant.orders_count)} طلب</p>
                                            <p className="text-xs text-gray-500">{formatIqdAmount(restaurant.revenue)}</p>
                                        </td>
                                        <td className="p-3 text-xs text-gray-600">
                                            <p>{formatDateTime(restaurant.created_at)}</p>
                                            <p className="text-gray-400">{formatDateTime(restaurant.last_order_at)}</p>
                                        </td>
                                        <td className="p-3">
                                            <div className="flex items-center gap-1">
                                                <Link
                                                    href={`/platform-admin/restaurants/${restaurant.id}`}
                                                    className="rounded-lg p-2 text-gray-600 transition hover:bg-gray-100"
                                                    aria-label="عرض التفاصيل"
                                                    title="عرض التفاصيل"
                                                >
                                                    <Eye className="size-4" />
                                                </Link>
                                                <button
                                                    type="button"
                                                    onClick={() => setRestaurantToDelete(restaurant)}
                                                    className="rounded-lg p-2 text-red-600 transition hover:bg-red-50"
                                                    aria-label="حذف المطعم"
                                                    title="حذف المطعم"
                                                >
                                                    <Trash2 className="size-4" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            <div className="flex items-center justify-between border-t p-4 text-sm text-gray-600">
                <span>
                    {restaurants.total > 0
                        ? `عرض ${formatCount(restaurants.from)}–${formatCount(restaurants.to)} من ${formatCount(restaurants.total)}`
                        : "لا توجد نتائج"}
                </span>
                <div className="flex items-center gap-1">
                    <button
                        type="button"
                        disabled={restaurants.current_page <= 1}
                        onClick={() => applyFilters({ page: restaurants.current_page - 1 })}
                        className="rounded-lg border p-1.5 disabled:opacity-40"
                        aria-label="الصفحة السابقة"
                    >
                        <ChevronRight className="size-4" />
                    </button>
                    <span className="px-2">
                        {restaurants.current_page} / {restaurants.last_page}
                    </span>
                    <button
                        type="button"
                        disabled={restaurants.current_page >= restaurants.last_page}
                        onClick={() => applyFilters({ page: restaurants.current_page + 1 })}
                        className="rounded-lg border p-1.5 disabled:opacity-40"
                        aria-label="الصفحة التالية"
                    >
                        <ChevronLeft className="size-4" />
                    </button>
                </div>
            </div>

            <DeleteRestaurantDialog
                restaurant={restaurantToDelete}
                onOpenChange={(open) => !open && setRestaurantToDelete(null)}
            />
        </section>
    );
}
