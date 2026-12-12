"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
    Bell,
    Building2,
    CircleHelp,
    Crown,
    LayoutDashboard,
    Loader2,
    LogOut,
    MapPinned,
    Menu,
    Palette,
    Settings,
    ReceiptText,
    TicketPercent,
    UtensilsCrossed,
    Users,
    X,
} from "lucide-react";
import BrandMark from "@/components/brand/brand-mark";
import { RestaurantTableIcon } from "@/components/icons/hugeicons-restaurant-table";
import { logoutAction } from "@/app/dashboard/account/actions";
import { ACCOUNT_NAV_ITEM, type AdminNavIcon, type AdminNavItem } from "./admin-nav";

const ICONS: Record<AdminNavIcon, React.ComponentType<{ className?: string; strokeWidth?: number }>> = {
    dashboard: LayoutDashboard,
    orders: ReceiptText,
    meals: UtensilsCrossed,
    offers: TicketPercent,
    branches: Building2,
    delivery: MapPinned,
    tables: RestaurantTableIcon,
    employees: Users,
    appearance: Palette,
    subscription: Crown,
};

/** Signs out from any page (it was only on the account page before). */
function LogoutButton() {
    const [pending, setPending] = useState(false);

    return (
        <button
            type="button"
            disabled={pending}
            onClick={async () => {
                setPending(true);
                try {
                    await logoutAction();
                } catch {
                    // redirect() inside the action ends the request; reaching here means the call failed.
                    setPending(false);
                }
            }}
            className="inline-flex items-center gap-2 text-sm text-ui-muted hover:text-ui-accent disabled:opacity-60"
        >
            {pending ? (
                <Loader2 className="size-[18px] animate-spin" strokeWidth={1.7} />
            ) : (
                <LogOut className="size-[18px]" strokeWidth={1.7} />
            )}
            تسجيل الخروج
        </button>
    );
}

export type AdminShellUser = {
    name: string;
    roleLabel: string;
    restaurantName: string | null;
    branchName: string | null;
};

function isActive(pathname: string, item: AdminNavItem) {
    return item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
}

function SidebarContent({
    items,
    user,
    pathname,
    onNavigate,
}: {
    items: AdminNavItem[];
    user: AdminShellUser;
    pathname: string;
    onNavigate?: () => void;
}) {
    return (
        <div className="flex h-full flex-col px-[22px] py-6">
            <Link href={items[0]?.href ?? "/"} onClick={onNavigate} className="inline-flex">
                <BrandMark />
            </Link>

            {(user.restaurantName || user.branchName) && (
                <div className="mt-6 rounded-[10px] border border-ui-line bg-ui-cream px-3.5 py-2.5">
                    {user.restaurantName && (
                        <p dir="auto" className="truncate text-sm font-semibold text-ui-ink">{user.restaurantName}</p>
                    )}
                    <p dir="auto" className="truncate text-xs text-ui-muted">{user.branchName ?? "جميع الفروع"}</p>
                </div>
            )}

            <nav aria-label="القائمة الرئيسية" className="mt-6 flex flex-col gap-2.5">
                {items.map((item) => {
                    const Icon = ICONS[item.icon];
                    const active = isActive(pathname, item);
                    return (
                        <Link
                            key={item.href}
                            href={item.href}
                            onClick={onNavigate}
                            aria-current={active ? "page" : undefined}
                            className={`flex h-[47px] items-center gap-3 rounded-[10px] px-3.5 text-[15px] transition-colors ${
                                active
                                    ? "bg-ui-active-bg font-semibold text-ui-accent"
                                    : "text-ui-muted hover:bg-ui-admin-bg hover:text-ui-ink"
                            }`}
                        >
                            <Icon className="size-[22px] shrink-0" strokeWidth={1.7} />
                            {item.label}
                        </Link>
                    );
                })}
            </nav>

            <div className="mt-auto border-t border-ui-line pt-5">
                <Link
                    href={ACCOUNT_NAV_ITEM.href}
                    onClick={onNavigate}
                    aria-current={isActive(pathname, ACCOUNT_NAV_ITEM) ? "page" : undefined}
                    title="إعدادات حسابي"
                    className={`group -mx-2 flex items-center gap-3 rounded-[10px] px-2 py-2 transition-colors ${
                        isActive(pathname, ACCOUNT_NAV_ITEM) ? "bg-ui-active-bg" : "hover:bg-ui-admin-bg"
                    }`}
                >
                    <span className="flex size-[38px] shrink-0 items-center justify-center rounded-full bg-ui-count-bg text-[15px] font-semibold text-ui-accent">
                        {user.name.trim().charAt(0) || "؟"}
                    </span>
                    <span className="min-w-0 flex-1">
                        <span dir="auto" className="block truncate text-sm font-semibold text-ui-ink">{user.name}</span>
                        <span className="block text-xs text-ui-muted">{user.roleLabel}</span>
                    </span>
                    <Settings
                        className="size-[18px] shrink-0 text-ui-muted transition-colors group-hover:text-ui-accent"
                        strokeWidth={1.7}
                        aria-label="إعدادات الحساب"
                    />
                </Link>
                <Link
                    href="/contact"
                    onClick={onNavigate}
                    className="mt-4 inline-flex items-center gap-2 text-sm text-ui-muted hover:text-ui-accent"
                >
                    <CircleHelp className="size-[18px]" strokeWidth={1.7} />
                    المساعدة والدعم
                </Link>
                <div className="mt-3">
                    <LogoutButton />
                </div>
            </div>
        </div>
    );
}

/**
 * Administration frame: a white 246-wide sidebar on the right of a pale gray workspace. Below the
 * `lg` breakpoint the sidebar becomes a drawer opening from the right.
 */
export default function AdminFrame({
    items,
    user,
    ordersHref,
    children,
}: {
    items: AdminNavItem[];
    user: AdminShellUser;
    ordersHref: string;
    children: ReactNode;
}) {
    const pathname = usePathname();
    const [open, setOpen] = useState(false);
    // Formatted in the viewer's locale; the span suppresses the server/client time-zone mismatch.
    const [today] = useState(() =>
        new Date().toLocaleDateString("ar-IQ-u-nu-latn", { weekday: "long", day: "numeric", month: "long", year: "numeric" }),
    );
    const toggleRef = useRef<HTMLButtonElement>(null);
    const drawerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!open) return;
        drawerRef.current?.querySelector<HTMLElement>("a,button")?.focus();
        const toggle = toggleRef.current;
        const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
        window.addEventListener("keydown", onKey);
        return () => {
            window.removeEventListener("keydown", onKey);
            toggle?.focus();
        };
    }, [open]);

    const current = [...items, ACCOUNT_NAV_ITEM].find((item) => isActive(pathname, item));

    return (
        <div dir="rtl" className="min-h-screen bg-ui-admin-bg text-ui-ink print:bg-white">
            <aside className="fixed inset-y-0 right-0 z-40 hidden w-[246px] border-l border-ui-line bg-white lg:block print:hidden">
                <SidebarContent items={items} user={user} pathname={pathname} />
            </aside>

            {open && <div className="fixed inset-0 z-[60] bg-ui-scrim lg:hidden" onClick={() => setOpen(false)} aria-hidden="true" />}
            <div
                ref={drawerRef}
                role="dialog"
                aria-modal="true"
                aria-label="القائمة الرئيسية"
                hidden={!open}
                className="fixed inset-y-0 right-0 z-[61] w-[280px] max-w-[85vw] overflow-y-auto border-l border-ui-line bg-white lg:hidden"
            >
                <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="إغلاق القائمة"
                    className="absolute left-3 top-6 flex size-10 items-center justify-center rounded-[10px] text-ui-ink hover:bg-ui-admin-bg"
                >
                    <X className="size-5" strokeWidth={1.7} />
                </button>
                <SidebarContent items={items} user={user} pathname={pathname} onNavigate={() => setOpen(false)} />
            </div>

            <div className="lg:mr-[246px] print:mr-0">
                <header className="mx-auto max-w-[1192px] px-4 sm:px-6 lg:px-8 print:hidden"><div className="flex h-[77px] items-center gap-3 border-b border-ui-line">
                    <button
                        ref={toggleRef}
                        type="button"
                        onClick={() => setOpen(true)}
                        aria-label="فتح القائمة"
                        aria-expanded={open}
                        className="flex size-[42px] items-center justify-center rounded-[10px] border border-ui-line bg-white text-ui-ink lg:hidden"
                    >
                        <Menu className="size-5" strokeWidth={1.7} />
                    </button>
                    <nav aria-label="مسار الصفحة" className="min-w-0 text-sm text-ui-muted">
                        <span className="hidden sm:inline">{user.restaurantName ?? "لوحة التحكم"}</span>
                        {current && (
                            <>
                                <span className="mx-2 hidden sm:inline">/</span>
                                <span className="font-semibold text-ui-ink">{current.label}</span>
                            </>
                        )}
                    </nav>
                    <div className="ms-auto flex items-center gap-3">
                        <span className="hidden text-sm text-ui-muted md:inline" suppressHydrationWarning>
                            {today}
                        </span>
                        <Link
                            href={ordersHref}
                            aria-label="الطلبات"
                            className="flex size-[42px] items-center justify-center rounded-[10px] border border-ui-line bg-white text-ui-ink hover:text-ui-accent"
                        >
                            <Bell className="size-5" strokeWidth={1.7} />
                        </Link>
                    </div>
                    </div>
                </header>
                {children}
            </div>
        </div>
    );
}
