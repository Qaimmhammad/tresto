"use client";

import { callAction } from "@/helpers/action-result";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Copy, ExternalLink, KeyRound, Pencil, Trash2 } from "lucide-react";
import type { PlatformRestaurantDetails } from "@/api/platform-admin/platform-admin";
import { BUSINESS_TYPES, type BusinessType } from "@/models/business-type";
import { ORDER_TYPE_LABELS } from "@/models/restaurant-account";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { resetAdminPasswordAction, updateRestaurantAction } from "../../../actions";
import {
    availabilityLabel,
    businessTypeLabel,
    formatCount,
    formatDateTime,
    formatIqdAmount,
    inputClassName,
    ORDER_STATUS_LABELS,
    ROLE_LABELS,
    subscriptionLabel,
} from "../../../platform-helpers";
import DeleteRestaurantDialog from "../../delete-restaurant-dialog";
import RestaurantStatusControl from "../../restaurant-status-control";
import RestaurantSubscriptionControl from "../../restaurant-subscription-control";

export default function RestaurantDetailsClient({ details }: { details: PlatformRestaurantDetails }) {
    const { restaurant, stats, plan_usage: planUsage } = details;
    const features = restaurant.plan_features;
    const availability = availabilityLabel(restaurant.availability);
    const admins = restaurant.users.filter((user) => user.role === "admin");

    const [isEditing, setIsEditing] = useState(false);
    const [isDeleting, setIsDeleting] = useState(false);
    const [passwordTarget, setPasswordTarget] = useState<{ id: string; userName: string } | null>(null);

    return (
        <div className="space-y-4">
            {/* Header */}
            <section className="rounded-2xl border bg-white p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <div className="flex size-16 items-center justify-center overflow-hidden rounded-xl bg-gray-100 text-2xl font-semibold text-primary">
                            {restaurant.settings?.logo_url ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img src={restaurant.settings.logo_url} alt="" className="size-full object-contain" />
                            ) : (
                                restaurant.name.charAt(0)
                            )}
                        </div>
                        <div>
                            <h1 className="text-2xl font-semibold">{restaurant.name}</h1>
                            <div className="mt-1 flex flex-wrap items-center gap-2 text-sm">
                                <span className="text-gray-600">{businessTypeLabel(restaurant.business_type).ar}</span>
                                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${availability.className}`}>
                                    {availability.label}
                                </span>
                            </div>
                            <a
                                href={`/r/${restaurant.slug}`}
                                target="_blank"
                                rel="noreferrer"
                                className="mt-1 inline-flex items-center gap-1 font-mono text-xs text-gray-500 hover:text-primary"
                                dir="ltr"
                            >
                                /r/{restaurant.slug}
                                <ExternalLink className="size-3" />
                            </a>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                        <RestaurantSubscriptionControl restaurantId={restaurant.id} restaurantName={restaurant.name} subscriptionType={restaurant.subscription_type} expiresAt={restaurant.subscription_expires_at} />
                        <RestaurantStatusControl restaurantId={restaurant.id} restaurantName={restaurant.name} status={restaurant.status} />
                        <button
                            type="button"
                            onClick={() => setIsEditing(true)}
                            className="flex h-10 items-center gap-1.5 rounded-lg border px-3 text-sm hover:bg-gray-50"
                        >
                            <Pencil className="size-4" />
                            تعديل
                        </button>
                        <button
                            type="button"
                            onClick={() => setIsDeleting(true)}
                            className="flex h-10 items-center gap-1.5 rounded-lg border border-red-200 px-3 text-sm text-red-600 hover:bg-red-50"
                        >
                            <Trash2 className="size-4" />
                            حذف
                        </button>
                    </div>
                </div>

                {restaurant.is_manually_closed && (
                    <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                        أغلق صاحب المطعم المطعم مؤقتاً منذ {formatDateTime(restaurant.manually_closed_at)}. القائمة
                        متاحة للزبائن لكن الطلبات متوقفة.
                    </p>
                )}
            </section>

            {/* Plan usage */}
            <section className="rounded-2xl border bg-white p-5">
                <div className="mb-3 flex items-center justify-between">
                    <h2 className="font-semibold">استخدام الباقة</h2>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${subscriptionLabel(restaurant.subscription_type).className}`}>
                        باقة {subscriptionLabel(restaurant.subscription_type).ar}
                    </span>
                </div>
                <div className="grid gap-3 sm:grid-cols-4">
                    <UsageItem label="الوجبات" used={planUsage.meals} limit={features.meals_limit} />
                    <UsageItem label="الفروع" used={planUsage.branches} limit={features.branches_limit} />
                    <FeatureItem label="الطاولات والطلب عبر QR" enabled={features.allows_tables} />
                    <FeatureItem label="الإضافة والتعديل" enabled={features.allows_management} />
                </div>
                <p className="mt-3 text-xs text-gray-500">
                    طرق الطلب المتاحة: {restaurant.allowed_order_types.map((type) => ORDER_TYPE_LABELS[type]).join("، ") || "لا يوجد"}
                </p>
            </section>

            {/* Stats */}
            <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <Stat label="إجمالي الطلبات" value={formatCount(stats.orders_count)} hint={`اليوم: ${formatCount(stats.orders_today)} · 30 يوماً: ${formatCount(stats.orders_last_30_days)}`} />
                <Stat label="إجمالي المبيعات" value={formatIqdAmount(stats.revenue_total)} hint={`30 يوماً: ${formatIqdAmount(stats.revenue_last_30_days)}`} />
                <Stat label="متوسط قيمة الطلب" value={formatIqdAmount(stats.average_order_value)} hint={`آخر طلب: ${formatDateTime(stats.last_order_at)}`} />
                <Stat label="الفروع / الطاولات" value={`${formatCount(restaurant.branches.length)} / ${formatCount(stats.tables_count)}`} />
                <Stat label="الأقسام / الوجبات" value={`${formatCount(restaurant.categories_count)} / ${formatCount(restaurant.meals_count)}`} />
                <Stat label="الخصومات (فعّالة / الكل)" value={`${formatCount(stats.active_discounts_count)} / ${formatCount(restaurant.discounts_count)}`} />
                <Stat label="أكواد الخصم (فعّالة / الكل)" value={`${formatCount(stats.active_promo_codes_count)} / ${formatCount(restaurant.promo_codes_count)}`} />
                <Stat label="الموظفون" value={formatCount(restaurant.users.length)} />
            </section>

            <div className="grid gap-4 lg:grid-cols-2">
                {/* General info */}
                <Card title="معلومات عامة">
                    <InfoRow label="المعرّف" value={<span className="font-mono text-xs" dir="ltr">{restaurant.id}</span>} />
                    <InfoRow label="الرابط (slug)" value={<span className="font-mono" dir="ltr">{restaurant.slug}</span>} />
                    <InfoRow label="نوع النشاط" value={`${businessTypeLabel(restaurant.business_type).ar} (${businessTypeLabel(restaurant.business_type).en})`} />
                    <InfoRow label="الباقة" value={`${subscriptionLabel(restaurant.subscription_type).ar} (${subscriptionLabel(restaurant.subscription_type).en})`} />
                    <InfoRow label="الإغلاق المؤقت" value={restaurant.is_manually_closed ? "مغلق من قبل صاحب المطعم" : "مفتوح"} />
                    <InfoRow label="تاريخ التسجيل" value={formatDateTime(restaurant.created_at)} />
                    <InfoRow label="آخر تحديث" value={formatDateTime(restaurant.updated_at)} />
                </Card>

                {/* Appearance */}
                <Card title="إعدادات الواجهة">
                    <InfoRow label="العنوان" value={restaurant.settings?.title || "—"} />
                    <InfoRow label="الوصف" value={restaurant.settings?.subtitle || "—"} />
                    <InfoRow label="اللون الأساسي" value={<ColorValue color={restaurant.settings?.primary_color} />} />
                    <InfoRow label="اللون الثانوي" value={<ColorValue color={restaurant.settings?.secondary_color} />} />
                    <InfoRow label="الشعار" value={restaurant.settings?.logo_url ? "مرفوع" : "لا يوجد"} />
                </Card>

                {/* Admin accounts */}
                <Card title="حسابات مدراء المطعم">
                    {admins.length === 0 ? (
                        <p className="text-sm text-gray-500">لا يوجد مدير لهذا المطعم.</p>
                    ) : (
                        <ul className="divide-y">
                            {admins.map((admin) => (
                                <li key={admin.id} className="flex items-center justify-between gap-3 py-2">
                                    <div>
                                        <p className="font-semibold">{admin.name}</p>
                                        <p className="font-mono text-xs text-gray-500" dir="ltr">{admin.user_name}</p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setPasswordTarget({ id: admin.id, userName: admin.user_name })}
                                        className="flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs hover:bg-gray-50"
                                    >
                                        <KeyRound className="size-3.5" />
                                        إعادة تعيين كلمة المرور
                                    </button>
                                </li>
                            ))}
                        </ul>
                    )}
                </Card>

                {/* Orders by status */}
                <Card title="الطلبات حسب الحالة">
                    {Object.keys(stats.orders_by_status).length === 0 ? (
                        <p className="text-sm text-gray-500">لا توجد طلبات بعد.</p>
                    ) : (
                        <div className="flex flex-wrap gap-2">
                            {Object.entries(stats.orders_by_status).map(([status, count]) => (
                                <span key={status} className="rounded-full bg-gray-100 px-3 py-1 text-sm">
                                    {ORDER_STATUS_LABELS[status] ?? status}: {formatCount(count)}
                                </span>
                            ))}
                        </div>
                    )}
                </Card>

                {/* Branches */}
                <Card title={`الفروع (${formatCount(restaurant.branches.length)})`}>
                    {restaurant.branches.length === 0 ? (
                        <p className="text-sm text-gray-500">لا توجد فروع.</p>
                    ) : (
                        <ul className="divide-y text-sm">
                            {restaurant.branches.map((branch) => (
                                <li key={branch.id} className="flex items-center justify-between gap-3 py-2">
                                    <div>
                                        <p className="font-semibold">{branch.name}</p>
                                        <p className="text-xs text-gray-500">{branch.address || "—"}</p>
                                    </div>
                                    <p className="text-xs text-gray-600">
                                        {formatCount(branch.tables_count)} طاولة · {formatCount(branch.orders_count)} طلب
                                    </p>
                                </li>
                            ))}
                        </ul>
                    )}
                </Card>

                {/* Staff */}
                <Card title={`الموظفون (${formatCount(restaurant.users.length)})`}>
                    {restaurant.users.length === 0 ? (
                        <p className="text-sm text-gray-500">لا يوجد موظفون.</p>
                    ) : (
                        <ul className="divide-y text-sm">
                            {restaurant.users.map((user) => (
                                <li key={user.id} className="flex items-center justify-between gap-3 py-2">
                                    <div>
                                        <p className="font-semibold">{user.name}</p>
                                        <p className="font-mono text-xs text-gray-500" dir="ltr">{user.user_name}</p>
                                    </div>
                                    <p className="text-xs text-gray-600">
                                        {ROLE_LABELS[user.role] ?? user.role}
                                        {user.branch ? ` · ${user.branch.name}` : ""}
                                    </p>
                                </li>
                            ))}
                        </ul>
                    )}
                </Card>
            </div>

            <EditRestaurantDialog
                open={isEditing}
                onOpenChange={setIsEditing}
                restaurant={restaurant}
            />

            <ResetPasswordDialog
                restaurantId={restaurant.id}
                target={passwordTarget}
                onClose={() => setPasswordTarget(null)}
            />

            <DeleteRestaurantDialog
                restaurant={isDeleting ? restaurant : null}
                onOpenChange={setIsDeleting}
                redirectTo="/platform-admin"
            />
        </div>
    );
}

function UsageItem({ label, used, limit }: { label: string; used: number; limit: number | null }) {
    const isOver = limit !== null && used > limit;
    const isFull = limit !== null && used >= limit;

    return (
        <div className="rounded-xl bg-gray-50 p-3">
            <p className="text-xs text-gray-500">{label}</p>
            <p className={`mt-1 text-lg font-semibold ${isOver ? "text-red-600" : isFull ? "text-amber-600" : ""}`}>
                {formatCount(used)} / {limit === null ? "غير محدود" : formatCount(limit)}
            </p>
            {isOver && <p className="text-xs text-red-600">يتجاوز حد الباقة (بيانات سابقة محفوظة)</p>}
        </div>
    );
}

function FeatureItem({ label, enabled }: { label: string; enabled: boolean }) {
    return (
        <div className="rounded-xl bg-gray-50 p-3">
            <p className="text-xs text-gray-500">{label}</p>
            <p className={`mt-1 text-lg font-semibold ${enabled ? "text-green-700" : "text-gray-400"}`}>
                {enabled ? "متاح" : "غير متاح"}
            </p>
        </div>
    );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
    return (
        <div className="rounded-2xl border bg-white p-4">
            <p className="text-xs text-gray-500">{label}</p>
            <p className="mt-1 text-xl font-semibold">{value}</p>
            {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
        </div>
    );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
    return (
        <section className="rounded-2xl border bg-white p-5">
            <h2 className="mb-3 font-semibold">{title}</h2>
            {children}
        </section>
    );
}

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
    return (
        <div className="flex items-start justify-between gap-4 border-b py-2 text-sm last:border-0">
            <span className="text-gray-500">{label}</span>
            <span className="text-left">{value}</span>
        </div>
    );
}

function ColorValue({ color }: { color: string | null | undefined }) {
    if (!color) {
        return <>—</>;
    }

    return (
        <span className="inline-flex items-center gap-2 font-mono" dir="ltr">
            <span className="size-4 rounded border" style={{ backgroundColor: color }} />
            {color}
        </span>
    );
}

function EditRestaurantDialog({
    open,
    onOpenChange,
    restaurant,
}: {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    restaurant: PlatformRestaurantDetails["restaurant"];
}) {
    const router = useRouter();
    const [name, setName] = useState(restaurant.name);
    const [businessType, setBusinessType] = useState<BusinessType>(restaurant.business_type);
    const [error, setError] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);

    async function handleSave(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setIsSaving(true);
        setError(null);

        const result = await callAction(() => updateRestaurantAction(restaurant.id, {
            name: name.trim(),
            business_type: businessType,
        }));

        setIsSaving(false);

        if (!result.success) {
            setError(result.message);
            return;
        }

        onOpenChange(false);
        router.refresh();
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent dir="rtl" className="sm:max-w-md">
                <DialogHeader className="pr-8 text-right">
                    <DialogTitle>تعديل بيانات المطعم</DialogTitle>
                    <DialogDescription>
                        لا يمكن تغيير رابط المطعم حتى لا تتعطل رموز QR والروابط المطبوعة. تُغيَّر الباقة من قائمة الباقة أعلى الصفحة.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={handleSave} className="space-y-4">
                    <label className="block space-y-1.5 text-sm">
                        <span className="font-semibold">اسم المطعم</span>
                        <input value={name} onChange={(event) => setName(event.target.value)} className={inputClassName} required minLength={3} maxLength={50} />
                    </label>

                    <label className="block space-y-1.5 text-sm">
                        <span className="font-semibold">نوع النشاط</span>
                        <select value={businessType} onChange={(event) => setBusinessType(event.target.value as BusinessType)} className={inputClassName}>
                            {BUSINESS_TYPES.map((type) => (
                                <option key={type} value={type}>{businessTypeLabel(type).ar}</option>
                            ))}
                        </select>
                    </label>


                    {error && <p className="text-sm text-red-600">{error}</p>}

                    <DialogFooter className="gap-2">
                        <button type="button" onClick={() => onOpenChange(false)} className="rounded-lg border px-4 py-2 text-sm">
                            إلغاء
                        </button>
                        <button type="submit" disabled={isSaving} className="rounded-[10px] bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50">
                            {isSaving ? "جارٍ الحفظ..." : "حفظ"}
                        </button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}

function ResetPasswordDialog({
    restaurantId,
    target,
    onClose,
}: {
    restaurantId: string;
    target: { id: string; userName: string } | null;
    onClose: () => void;
}) {
    const [newPassword, setNewPassword] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isResetting, setIsResetting] = useState(false);
    const [copied, setCopied] = useState(false);

    function close() {
        setNewPassword(null);
        setError(null);
        setCopied(false);
        onClose();
    }

    async function handleReset() {
        if (!target) {
            return;
        }

        setIsResetting(true);
        setError(null);

        const result = await callAction(() => resetAdminPasswordAction(restaurantId, target.id));

        setIsResetting(false);

        if (!result.success) {
            setError(result.message);
            return;
        }

        setNewPassword(result.data.password);
    }

    return (
        <Dialog open={target !== null} onOpenChange={(open) => !open && close()}>
            <DialogContent dir="rtl" className="sm:max-w-md">
                <DialogHeader className="pr-8 text-right">
                    <DialogTitle>إعادة تعيين كلمة مرور «{target?.userName}»</DialogTitle>
                    <DialogDescription>
                        سيتم إنشاء كلمة مرور قوية جديدة وتسجيل خروج هذا الحساب من جميع الأجهزة.
                    </DialogDescription>
                </DialogHeader>

                {newPassword ? (
                    <div className="space-y-2">
                        <p className="text-sm">كلمة المرور الجديدة (لن تظهر مرة أخرى):</p>
                        <div className="flex items-center gap-2">
                            <code className="flex-1 rounded-lg bg-gray-100 px-3 py-2 font-mono text-sm" dir="ltr">
                                {newPassword}
                            </code>
                            <button
                                type="button"
                                onClick={async () => {
                                    await navigator.clipboard.writeText(newPassword);
                                    setCopied(true);
                                }}
                                className="flex items-center gap-1 rounded-lg border px-3 py-2 text-xs"
                            >
                                <Copy className="size-3.5" />
                                {copied ? "تم النسخ" : "نسخ"}
                            </button>
                        </div>
                    </div>
                ) : (
                    error && <p className="text-sm text-red-600">{error}</p>
                )}

                <DialogFooter className="gap-2">
                    <button type="button" onClick={close} className="rounded-lg border px-4 py-2 text-sm">
                        {newPassword ? "تم" : "إلغاء"}
                    </button>
                    {!newPassword && (
                        <button
                            type="button"
                            onClick={handleReset}
                            disabled={isResetting}
                            className="rounded-[10px] bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-50"
                        >
                            {isResetting ? "جارٍ الإنشاء..." : "إنشاء كلمة مرور جديدة"}
                        </button>
                    )}
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
