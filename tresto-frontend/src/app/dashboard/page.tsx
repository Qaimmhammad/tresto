import Link from "next/link";

import {
  Store,
  Hamburger,
  User,
  ShoppingBag,
  TicketPercent,
  ChevronLeft,
  ExternalLink,
  Mail,
  Wallet,
} from "lucide-react";
import { AdminPage, AdminPageHeader } from "@/components/admin/admin-page";

import UrlComponent from "../components/search-params-component";


import { RestaurantTableIcon } from "@/components/icons/hugeicons-restaurant-table";
import getSummary from "@/api/dashboard/get-summary";
import { getCurrentUser } from "@/app/api/auth/user";
import RestaurantAvailabilityToggle from "./restaurant-availability-toggle";


export default async function DashboardPage(
) {
  const [summary, currentUser] = await Promise.all([
    getSummary(),
    getCurrentUser(),
  ]);


  const allowsTables = currentUser?.restaurant?.plan_features.allows_tables !== false;
  const shareUrl = currentUser?.slug ? `/r/${currentUser.slug}` : null;

  // Metric order from the right: orders, meals, branches, tables.
  const statCards = [
    { title: "طلبات اليوم", value: summary.ordersTodayCount, note: `${summary.ordersCount.toLocaleString("en-US")} طلب إجمالاً`, icon: ShoppingBag, href: "/dashboard/orders?period=today" },
    { title: "الوجبات", value: summary.mealsCount, note: "في قائمة الطعام", icon: Hamburger, href: "/dashboard/meals" },
    { title: "الفروع", value: summary.branchesCount, note: "فروع المطعم", icon: Store, href: "/dashboard/branches" },
    ...(allowsTables
      ? [{ title: "الطاولات", value: summary.tablesCount, note: "مع رموز QR", icon: RestaurantTableIcon, href: "/dashboard/tables" }]
      : [{ title: "الموظفون", value: summary.employeesCount, note: "في فريق العمل", icon: User, href: "/dashboard/employees" }]),
  ];

  const sales = summary.sales;
  const salesCards = sales
    ? [
        { title: "مبيعات اليوم", value: sales.today.revenue, note: `${sales.today.orders.toLocaleString("en-US")} طلب`, href: "/dashboard/orders?period=today" },
        { title: "مبيعات هذا الأسبوع", value: sales.week.revenue, note: `${sales.week.orders.toLocaleString("en-US")} طلب`, href: "/dashboard/orders?period=week" },
        { title: "مبيعات هذا الشهر", value: sales.month.revenue, note: `${sales.month.orders.toLocaleString("en-US")} طلب`, href: "/dashboard/orders?period=month" },
        { title: "متوسط قيمة الطلب", value: sales.averageOrderValue, note: "لكل الطلبات", href: "/dashboard/orders?period=all" },
      ]
    : [];

  return (
    <AdminPage>
      <AdminPageHeader
        title="مرحباً بعودتك"
        description="إليك نظرة سريعة على أداء مطعمك."
        actions={
          shareUrl && (
            <Link
              href={shareUrl}
              target="_blank"
              className="inline-flex h-[46px] items-center gap-2 rounded-[10px] border border-ui-line bg-white px-5 text-[15px] font-semibold text-ui-ink hover:border-ui-accent"
            >
              <ExternalLink className="size-[18px]" strokeWidth={1.7} />
              فتح المنيو
            </Link>
          )
        }
      />

      <UrlComponent slug={currentUser?.slug || null} />

      {/* Manual open / close (restaurant admin only) */}
      {currentUser?.user.role === "admin" && currentUser.restaurant && (
        <RestaurantAvailabilityToggle restaurant={currentUser.restaurant} />
      )}

      {/* Without an email a forgotten password can only be reset by support. */}
      {currentUser?.user.role === "admin" && !currentUser.user.email && (
        <Link
          href="/dashboard/account"
          className="flex items-center gap-3 rounded-2xl border border-[#f0d9a8] bg-ui-upload-bg p-4 transition-colors hover:border-ui-accent/40"
        >
          <Mail className="size-6 shrink-0 text-amber-600" strokeWidth={1.7} />
          <span className="min-w-0 flex-1 text-sm leading-relaxed">
            <span className="block font-semibold text-ui-ink">أضف بريدك الإلكتروني</span>
            <span className="text-ui-muted">بدونه لا يمكنك استعادة كلمة المرور بنفسك إذا نسيتها.</span>
          </span>
          <ChevronLeft className="size-5 shrink-0 text-ui-muted" strokeWidth={1.7} />
        </Link>
      )}

      {/* Sales (restaurant admin only); rejected and cancelled orders are not counted. */}
      {salesCards.length > 0 && (
        <section aria-labelledby="sales-heading" className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="sales-heading" className="text-xl font-semibold">المبيعات</h2>
            <p className="text-xs text-ui-muted">لا تشمل الطلبات المرفوضة أو الملغاة</p>
          </div>
          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            {salesCards.map((card) => (
              <Link
                key={card.title}
                href={card.href}
                className="flex min-h-[124px] flex-col rounded-[14px] border border-ui-line bg-white p-5 transition-colors hover:border-ui-accent/40"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm text-ui-muted">{card.title}</span>
                  <Wallet className="size-[22px] text-ui-accent" strokeWidth={1.7} />
                </div>
                <span className="mt-auto text-2xl font-semibold leading-none text-ui-ink sm:text-[30px]">
                  {card.value.toLocaleString("en-US")} <span className="text-base font-normal text-ui-muted">د.ع</span>
                </span>
                <span className="mt-2 text-xs text-ui-positive">{card.note}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Metrics */}
      <section className="grid grid-cols-2 gap-4 xl:grid-cols-4" aria-label="ملخص">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.title}
              href={card.href}
              className="flex min-h-[138px] flex-col rounded-[14px] border border-ui-line bg-white p-5 transition-colors hover:border-ui-accent/40"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm text-ui-muted">{card.title}</span>
                <Icon className="size-[22px] text-ui-accent" strokeWidth={1.7} />
              </div>
              <span className="mt-auto text-3xl font-semibold leading-none text-ui-ink sm:text-[40px]">
                {card.value.toLocaleString("en-US")}
              </span>
              <span className="mt-2 text-xs text-ui-positive">{card.note}</span>
            </Link>
          );
        })}
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        {/* Recent / most ordered */}
        <div className="rounded-2xl border border-ui-line bg-white p-6 md:row-span-2">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">أكثر الوجبات طلباً</h2>
            <Link href="/dashboard/orders?period=all" className="text-sm font-semibold text-ui-accent hover:underline">
              كل الطلبات
            </Link>
          </div>
          {summary.mostOrderedItems.length > 0 ? (
            <ul className="mt-4 divide-y divide-ui-line">
              {summary.mostOrderedItems.map((item, index) => (
                <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-[10px] bg-ui-active-bg text-sm font-semibold text-ui-accent">
                      {(index + 1).toLocaleString("en-US")}
                    </span>
                    <span className="truncate text-[15px] font-semibold">{item.name}</span>
                  </span>
                  <span className="shrink-0 text-sm text-ui-muted">{item.ordersCount.toLocaleString("en-US")} طلب</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-6 rounded-[14px] bg-ui-admin-bg px-4 py-10 text-center text-sm text-ui-muted">
              ستظهر إحصائيات الوجبات هنا بعد وصول الطلبات.
            </p>
          )}
        </div>

        {/* Team */}
        <Link
          href="/dashboard/employees"
          className="flex items-center gap-4 rounded-2xl border border-ui-line bg-white p-6 transition-colors hover:border-ui-accent/40"
        >
          <span className="flex size-12 shrink-0 items-center justify-center rounded-[14px] bg-ui-cream text-ui-accent">
            <User className="size-6" strokeWidth={1.7} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-xl font-semibold">فريق العمل</span>
            <span className="block text-sm text-ui-muted">{summary.employeesCount.toLocaleString("en-US")} موظف · إدارة الحسابات والصلاحيات</span>
          </span>
          <ChevronLeft className="size-5 shrink-0 text-ui-muted" strokeWidth={1.7} />
        </Link>

        {/* Offers / menu management */}
        <Link
          href="/dashboard/offers"
          className="flex items-center gap-4 rounded-2xl border border-ui-line bg-white p-6 transition-colors hover:border-ui-accent/40"
        >
          <span className="flex size-12 shrink-0 items-center justify-center rounded-[14px] bg-ui-cream text-ui-accent">
            <TicketPercent className="size-6" strokeWidth={1.7} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-xl font-semibold">العروض والخصومات</span>
            <span className="block text-sm text-ui-muted">إدارة خصومات الوجبات وأكواد الخصم</span>
          </span>
          <ChevronLeft className="size-5 shrink-0 text-ui-muted" strokeWidth={1.7} />
        </Link>
      </section>
    </AdminPage>
  );
}
