"use client";

import { callAction } from "@/helpers/action-result";

import { useState } from "react";
import {
    BadgePercent,
    CalendarClock,
    Check,
    Copy,
    LoaderCircle,
    Pencil,
    Plus,
    ShoppingBag,
    TicketPercent,
    Trash2,
    Users,
    Utensils,
} from "lucide-react";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import type Discount from "@/models/discount-model";
import type { DiscountMeal } from "@/models/discount-model";
import type PromoCode from "@/models/promo-code-model";
import type { OrderType } from "@/models/restaurant-account";
import { formatOrderTypes } from "@/helpers/order-types";
import { deleteDiscountAction, deletePromoCodeAction } from "./actions";
import DiscountFormDialog from "./discount-form-dialog";
import { useSubscription } from "../subscription/subscription-provider";
import PromoCodeFormDialog from "./promo-code-form-dialog";
import {
    describeDiscountValue,
    formatDate,
    formatPrice,
    getDiscountStatus,
    getPromoCodeStatus,
    OfferStatus,
    STATUS_LABELS,
} from "./offer-helpers";
import DiscountRoundingSetting from "./discount-rounding-setting";
import type { DiscountRounding } from "./actions";

type OffersClientProps = {
    initialDiscounts: Discount[];
    initialPromoCodes: PromoCode[];
    meals: DiscountMeal[];
    loadError: string | null;
    /** null when it could not be loaded; the setting then shows nothing selected. */
    discountRounding: DiscountRounding | null;
};

type Tab = "discounts" | "promo-codes";

type DeleteTarget =
    | { kind: "discount"; id: string; name: string }
    | { kind: "promo-code"; id: string; name: string };

export default function OffersClient({
    initialDiscounts,
    initialPromoCodes,
    meals,
    loadError,
    discountRounding,
}: OffersClientProps) {
    const [activeTab, setActiveTab] = useState<Tab>("discounts");
    const { guard } = useSubscription();
    const [discounts, setDiscounts] = useState(initialDiscounts);
    const [promoCodes, setPromoCodes] = useState(initialPromoCodes);

    const [isDiscountFormOpen, setIsDiscountFormOpen] = useState(false);
    const [editingDiscount, setEditingDiscount] = useState<Discount | null>(null);

    const [isPromoCodeFormOpen, setIsPromoCodeFormOpen] = useState(false);
    const [editingPromoCode, setEditingPromoCode] = useState<PromoCode | null>(null);

    const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);
    const [pageMessage, setPageMessage] = useState<{ type: "error" | "success"; text: string } | null>(
        loadError ? { type: "error", text: loadError } : null
    );

    function openDiscountForm(discount: Discount | null) {
        guard(() => {
            setEditingDiscount(discount);
            setIsDiscountFormOpen(true);
        });
    }

    function openPromoCodeForm(promoCode: PromoCode | null) {
        guard(() => {
            setEditingPromoCode(promoCode);
            setIsPromoCodeFormOpen(true);
        });
    }

    function handleDiscountSaved(savedDiscount: Discount) {
        setDiscounts((previous) =>
            previous.some((discount) => discount.id === savedDiscount.id)
                ? previous.map((discount) => (discount.id === savedDiscount.id ? savedDiscount : discount))
                : [savedDiscount, ...previous]
        );

        setIsDiscountFormOpen(false);
        setPageMessage({
            type: "success",
            text: editingDiscount ? "تم تحديث الخصم بنجاح." : "تم إنشاء الخصم بنجاح.",
        });
    }

    function handlePromoCodeSaved(savedPromoCode: PromoCode) {
        const isNew = !promoCodes.some((promoCode) => promoCode.id === savedPromoCode.id);

        setPromoCodes((previous) =>
            isNew
                ? [savedPromoCode, ...previous]
                : previous.map((promoCode) => (promoCode.id === savedPromoCode.id ? savedPromoCode : promoCode))
        );

        setIsPromoCodeFormOpen(false);
        setPageMessage({
            type: "success",
            text: isNew ? "تم إنشاء كود الخصم بنجاح." : "تم تحديث كود الخصم بنجاح.",
        });
    }

    async function handleConfirmDelete() {
        if (!deleteTarget) {
            return;
        }

        setIsDeleting(true);

        const result = deleteTarget.kind === "discount"
            ? await callAction(() => deleteDiscountAction(deleteTarget.id))
            : await callAction(() => deletePromoCodeAction(deleteTarget.id));

        setIsDeleting(false);

        if (!result.success) {
            setPageMessage({ type: "error", text: result.message });
            setDeleteTarget(null);
            return;
        }

        if (deleteTarget.kind === "discount") {
            setDiscounts((previous) => previous.filter((discount) => discount.id !== deleteTarget.id));
            setPageMessage({ type: "success", text: "تم حذف الخصم بنجاح." });
        } else {
            setPromoCodes((previous) => previous.filter((promoCode) => promoCode.id !== deleteTarget.id));
            setPageMessage({ type: "success", text: "تم حذف كود الخصم بنجاح." });
        }

        setDeleteTarget(null);
    }

    return (
        <>
            <main className="min-h-screen pb-28" dir="rtl">
                <div className="mx-auto w-full max-w-[1192px] px-4 py-6 sm:px-6 lg:px-8">
                    <header className="mb-6">
                        <h1 className="text-2xl font-semibold">العروض والخصومات</h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            الخصومات تُطبَّق تلقائياً على الوجبات، وأكواد الخصم مستقلة يُدخلها الزبائن عند الطلب ويمكن الجمع بينهما.
                        </p>
                    </header>

                    <DiscountRoundingSetting initialRounding={discountRounding} />

                    <div className="mb-6 grid grid-cols-2 gap-2 rounded-xl bg-muted p-1" role="tablist">
                        <TabButton
                            isActive={activeTab === "discounts"}
                            onClick={() => setActiveTab("discounts")}
                            icon={<BadgePercent size={18} />}
                            label="الخصومات"
                            count={discounts.length}
                        />
                        <TabButton
                            isActive={activeTab === "promo-codes"}
                            onClick={() => setActiveTab("promo-codes")}
                            icon={<TicketPercent size={18} />}
                            label="أكواد الخصم"
                            count={promoCodes.length}
                        />
                    </div>

                    {pageMessage && (
                        <div
                            role="status"
                            className={`mb-4 flex items-start justify-between gap-3 rounded-xl p-3 text-sm ${pageMessage.type === "error"
                                ? "bg-ui-context-bg text-ui-accent"
                                : "bg-green-50 text-green-700"
                                }`}
                        >
                            <span>{pageMessage.text}</span>
                            <button
                                type="button"
                                onClick={() => setPageMessage(null)}
                                className="shrink-0 text-xs font-semibold underline"
                            >
                                إخفاء
                            </button>
                        </div>
                    )}

                    {activeTab === "discounts" ? (
                        <section className="space-y-3">
                            {discounts.length === 0 ? (
                                <EmptyState
                                    icon={<BadgePercent size={40} className="mb-3 text-muted-foreground" />}
                                    title="لا توجد خصومات بعد"
                                    description="أضف خصماً واختر الوجبات التي يُطبَّق عليها."
                                />
                            ) : (
                                discounts.map((discount) => (
                                    <DiscountCard
                                        key={discount.id}
                                        discount={discount}
                                        onEdit={() => openDiscountForm(discount)}
                                        onDelete={() =>
                                            guard(() => setDeleteTarget({ kind: "discount", id: discount.id, name: discount.name }))
                                        }
                                    />
                                ))
                            )}
                        </section>
                    ) : (
                        <section className="space-y-3">
                            {promoCodes.length === 0 ? (
                                <EmptyState
                                    icon={<TicketPercent size={40} className="mb-3 text-muted-foreground" />}
                                    title="لا توجد أكواد خصم بعد"
                                    description="أنشئ كوداً بنسبة أو مبلغ ثابت ليستخدمه الزبائن عند الطلب."
                                />
                            ) : (
                                promoCodes.map((promoCode) => (
                                    <PromoCodeCard
                                        key={promoCode.id}
                                        promoCode={promoCode}
                                        onEdit={() => openPromoCodeForm(promoCode)}
                                        onDelete={() =>
                                            guard(() => setDeleteTarget({ kind: "promo-code", id: promoCode.id, name: promoCode.code }))
                                        }
                                    />
                                ))
                            )}
                        </section>
                    )}
                </div>
            </main>

            <div className="fixed bottom-0 left-0 right-0 lg:right-[246px] z-40 border-t bg-background/95 p-4 " dir="rtl">
                <div className="mx-auto flex w-full max-w-[1128px] justify-start">
                    <button
                        type="button"
                        onClick={() =>
                            activeTab === "discounts" ? openDiscountForm(null) : openPromoCodeForm(null)
                        }
                        className="flex h-12 items-center gap-2 rounded-xl bg-primary px-6 font-semibold text-primary-foreground"
                    >
                        <Plus size={20} />
                        {activeTab === "discounts" ? "إضافة خصم" : "إضافة كود خصم"}
                    </button>
                </div>
            </div>

            <DiscountFormDialog
                open={isDiscountFormOpen}
                discount={editingDiscount}
                meals={meals}
                onOpenChange={setIsDiscountFormOpen}
                onSaved={handleDiscountSaved}
            />

            <PromoCodeFormDialog
                open={isPromoCodeFormOpen}
                promoCode={editingPromoCode}
                onOpenChange={setIsPromoCodeFormOpen}
                onSaved={handlePromoCodeSaved}
            />

            <AlertDialog
                open={!!deleteTarget}
                onOpenChange={(open) => {
                    if (!open && !isDeleting) {
                        setDeleteTarget(null);
                    }
                }}
            >
                <AlertDialogContent dir="rtl">
                    <AlertDialogHeader className="text-right">
                        <AlertDialogTitle>
                            {deleteTarget?.kind === "discount" ? "حذف الخصم؟" : "حذف كود الخصم؟"}
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            {deleteTarget?.kind === "discount"
                                ? `سيتم حذف الخصم "${deleteTarget?.name}" وإزالته من جميع الوجبات. الطلبات السابقة لن تتأثر.`
                                : `سيتم حذف الكود "${deleteTarget?.name}" ولن يتمكن الزبائن من استخدامه. الطلبات السابقة لن تتأثر.`}
                        </AlertDialogDescription>
                    </AlertDialogHeader>

                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isDeleting}>إلغاء</AlertDialogCancel>
                        <AlertDialogAction
                            disabled={isDeleting}
                            className="bg-destructive text-white hover:bg-destructive/90"
                            onClick={(event) => {
                                event.preventDefault();
                                handleConfirmDelete();
                            }}
                        >
                            {isDeleting ? (
                                <>
                                    <LoaderCircle className="h-4 w-4 animate-spin" />
                                    جاري الحذف...
                                </>
                            ) : (
                                <>
                                    <Trash2 className="h-4 w-4" />
                                    حذف
                                </>
                            )}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

function TabButton({
    isActive,
    onClick,
    icon,
    label,
    count,
}: {
    isActive: boolean;
    onClick: () => void;
    icon: React.ReactNode;
    label: string;
    count: number;
}) {
    return (
        <button
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={onClick}
            className={`flex h-11 items-center justify-center gap-2 rounded-[10px] text-sm font-semibold transition ${isActive
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:text-foreground"
                }`}
        >
            {icon}
            {label}
            <span
                className={`rounded-full px-2 py-0.5 text-xs ${isActive ? "bg-white/20" : "bg-background"}`}
            >
                {count}
            </span>
        </button>
    );
}

function StatusBadge({ status }: { status: OfferStatus }) {
    const { label, className } = STATUS_LABELS[status];

    return (
        <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${className}`}>
            {label}
        </span>
    );
}

function CardActions({ onEdit, onDelete }: { onEdit: () => void; onDelete: () => void }) {
    return (
        <div className="flex items-center gap-2">
            <button
                type="button"
                onClick={onEdit}
                aria-label="تعديل"
                title="تعديل"
                className="flex h-9 w-9 items-center justify-center rounded-lg border hover:bg-muted"
            >
                <Pencil size={17} />
            </button>
            <button
                type="button"
                onClick={onDelete}
                aria-label="حذف"
                title="حذف"
                className="flex h-9 w-9 items-center justify-center rounded-lg border text-destructive hover:bg-destructive/10"
            >
                <Trash2 size={17} />
            </button>
        </div>
    );
}

function DiscountCard({
    discount,
    onEdit,
    onDelete,
}: {
    discount: Discount;
    onEdit: () => void;
    onDelete: () => void;
}) {
    const visibleMeals = discount.meals.slice(0, 3);
    const hiddenMealsCount = discount.meals.length - visibleMeals.length;

    return (
        <article className="rounded-xl border bg-card p-4">
            <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                        <BadgePercent size={22} />
                    </div>
                    <div className="min-w-0">
                        <h3 className="truncate font-semibold">{discount.name}</h3>
                        <p className="mt-0.5 text-sm font-semibold text-primary">
                            {describeDiscountValue(discount)}
                        </p>
                    </div>
                </div>
                <StatusBadge status={getDiscountStatus(discount)} />
            </div>

            <div className="mt-3 space-y-2 text-sm text-muted-foreground">
                <OrderTypesLine orderTypes={discount.orderTypes} />

                {(discount.startsAt || discount.endsAt) && (
                    <p className="flex items-center gap-2">
                        <CalendarClock size={16} className="shrink-0" />
                        <span>
                            {discount.startsAt ? `من ${formatDate(discount.startsAt)}` : "يبدأ فوراً"}
                            {" — "}
                            {discount.endsAt ? `حتى ${formatDate(discount.endsAt)}` : "بدون تاريخ انتهاء"}
                        </span>
                    </p>
                )}

                <div className="flex items-start gap-2">
                    <Utensils size={16} className="mt-0.5 shrink-0" />
                    {discount.meals.length === 0 ? (
                        <span>غير مرتبط بأي وجبة</span>
                    ) : (
                        <div className="flex flex-wrap gap-1.5">
                            {visibleMeals.map((meal) => (
                                <span key={meal.id} className="rounded-md bg-muted px-2 py-0.5 text-xs text-foreground">
                                    {meal.name}
                                </span>
                            ))}
                            {hiddenMealsCount > 0 && (
                                <span className="rounded-md bg-muted px-2 py-0.5 text-xs text-foreground">
                                    +{hiddenMealsCount} أخرى
                                </span>
                            )}
                        </div>
                    )}
                </div>
            </div>

            <div className="mt-3 flex justify-end border-t pt-3">
                <CardActions onEdit={onEdit} onDelete={onDelete} />
            </div>
        </article>
    );
}

function PromoCodeCard({
    promoCode,
    onEdit,
    onDelete,
}: {
    promoCode: PromoCode;
    onEdit: () => void;
    onDelete: () => void;
}) {
    const [isCopied, setIsCopied] = useState(false);

    async function copyCode() {
        try {
            await navigator.clipboard.writeText(promoCode.code);
            setIsCopied(true);
            setTimeout(() => setIsCopied(false), 1500);
        } catch {
            setIsCopied(false);
        }
    }

    const usageText = promoCode.usageLimit
        ? `${promoCode.usedCount} / ${promoCode.usageLimit}`
        : `${promoCode.usedCount} (غير محدود)`;

    return (
        <article className="rounded-xl border bg-card p-4">
            <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2">
                    <span
                        dir="ltr"
                        className="truncate rounded-lg border border-dashed border-primary/50 bg-primary/5 px-3 py-1.5 font-mono text-base font-semibold tracking-wider text-primary"
                    >
                        {promoCode.code}
                    </span>
                    <button
                        type="button"
                        onClick={copyCode}
                        aria-label="نسخ الكود"
                        title="نسخ الكود"
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted"
                    >
                        {isCopied ? <Check size={16} className="text-green-600" /> : <Copy size={16} />}
                    </button>
                </div>
                <StatusBadge status={getPromoCodeStatus(promoCode)} />
            </div>

            <p className="mt-3 text-sm font-semibold text-primary">
                {describeDiscountValue(promoCode)}
                <span className="font-normal text-muted-foreground"> · على إجمالي الطلب</span>
            </p>

            <div className="mt-2 text-sm text-muted-foreground">
                <OrderTypesLine orderTypes={promoCode.orderTypes} />
            </div>

            <dl className="mt-3 grid grid-cols-2 gap-2 text-sm">
                <InfoItem label="مرات الاستخدام" value={usageText} />
                <InfoItem
                    label="الحد الأدنى للطلب"
                    value={promoCode.minOrderAmount ? formatPrice(promoCode.minOrderAmount) : "بدون حد"}
                />
                <InfoItem
                    label="لكل زبون"
                    value={promoCode.usageLimitPerCustomer ? `${promoCode.usageLimitPerCustomer} مرة` : "غير محدود"}
                    icon={<Users size={14} />}
                />
                <InfoItem
                    label="ينتهي في"
                    value={promoCode.expiresAt ? formatDate(promoCode.expiresAt) : "بدون انتهاء"}
                    icon={<CalendarClock size={14} />}
                />
            </dl>

            <div className="mt-3 flex justify-end border-t pt-3">
                <CardActions onEdit={onEdit} onDelete={onDelete} />
            </div>
        </article>
    );
}

/**
 * "يطبق على: توصيل" for offers limited to some order types; nothing when every type is covered.
 */
function OrderTypesLine({ orderTypes }: { orderTypes: OrderType[] }) {
    const label = formatOrderTypes(orderTypes);

    if (!label) {
        return null;
    }

    return (
        <p className="flex items-center gap-2">
            <ShoppingBag size={16} className="shrink-0" />
            <span>يطبق على: {label}</span>
        </p>
    );
}

function InfoItem({ label, value, icon }: { label: string; value: string; icon?: React.ReactNode }) {
    return (
        <div className="rounded-lg bg-muted/60 p-2.5">
            <dt className="flex items-center gap-1 text-xs text-muted-foreground">
                {icon}
                {label}
            </dt>
            <dd className="mt-0.5 font-semibold">{value}</dd>
        </div>
    );
}

function EmptyState({
    icon,
    title,
    description,
}: {
    icon: React.ReactNode;
    title: string;
    description: string;
}) {
    return (
        <div className="flex min-h-64 flex-col items-center justify-center rounded-xl border border-dashed p-6 text-center">
            {icon}
            <h3 className="font-semibold">{title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{description}</p>
        </div>
    );
}
