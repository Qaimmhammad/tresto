"use client";

import { callAction } from "@/helpers/action-result";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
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
import { SUBSCRIPTION_TYPES, type SubscriptionType } from "@/models/restaurant-account";
import { updateRestaurantSubscriptionAction } from "../actions";
import { subscriptionLabel } from "../platform-helpers";
import { formatSubscriptionDate } from "@/helpers/subscription";

/** "YYYY-MM-DD" of an instant, as a day in Baghdad (what the date input shows and the API expects). */
function toBaghdadDay(iso: string): string {
    return new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Baghdad" });
}

/** Default end date for a new paid period: one month from today. */
function oneMonthFromToday(): string {
    const date = new Date();
    date.setMonth(date.getMonth() + 1);
    return toBaghdadDay(date.toISOString());
}

type RestaurantSubscriptionControlProps = {
    restaurantId: string;
    restaurantName: string;
    subscriptionType: SubscriptionType;
    /** End of the paid period (ISO), or null when it does not expire. */
    expiresAt?: string | null;
    compact?: boolean;
};

/**
 * Quick plan switcher (restaurants table + details page). Every change is confirmed, sent to the
 * dedicated subscription endpoint, and the page data is refreshed without a full reload.
 */
export default function RestaurantSubscriptionControl({
    restaurantId,
    restaurantName,
    subscriptionType,
    expiresAt = null,
    compact = false,
}: RestaurantSubscriptionControlProps) {
    const router = useRouter();
    // The plan just saved here, shown until router.refresh() brings the same value from the server.
    const [savedPlan, setSavedPlan] = useState<SubscriptionType | null>(null);
    const currentPlan = savedPlan ?? subscriptionType;
    const [savedExpiry, setSavedExpiry] = useState<string | null | undefined>(undefined);
    const currentExpiry = savedExpiry === undefined ? expiresAt : savedExpiry;
    const [pendingPlan, setPendingPlan] = useState<SubscriptionType | null>(null);
    // "YYYY-MM-DD", or "" for no end date. Filled in when the dialog opens.
    const [expiresOn, setExpiresOn] = useState("");

    function openDialog(plan: SubscriptionType) {
        setExpiresOn(
            plan === "free"
                ? ""
                : plan === currentPlan && currentExpiry
                  ? toBaghdadDay(currentExpiry)
                  : oneMonthFromToday()
        );
        setPendingPlan(plan);
    }
    const [isSaving, setIsSaving] = useState(false);
    const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

    useEffect(() => {
        if (message?.type !== "success") {
            return;
        }

        const timeoutId = setTimeout(() => setMessage(null), 4000);
        return () => clearTimeout(timeoutId);
    }, [message]);

    async function confirmChange() {
        if (!pendingPlan) {
            return;
        }

        setIsSaving(true);
        setMessage(null);

        const result = await callAction(() =>
            updateRestaurantSubscriptionAction(restaurantId, pendingPlan, pendingPlan === "free" ? null : expiresOn || null)
        );

        setIsSaving(false);
        setPendingPlan(null);

        if (!result.success) {
            setMessage({ type: "error", text: result.message });
            return;
        }

        const planChanged = result.data.subscriptionType !== currentPlan;
        setSavedPlan(result.data.subscriptionType);
        setSavedExpiry(result.data.subscriptionExpiresAt);
        setMessage({
            type: "success",
            text: planChanged
                ? `تم تغيير الباقة إلى «${subscriptionLabel(result.data.subscriptionType).ar}».`
                : "تم تحديث تاريخ انتهاء الاشتراك.",
        });
        router.refresh();
    }

    const label = subscriptionLabel(currentPlan);

    return (
        <div>
            <select
                aria-label="باقة الاشتراك"
                value={currentPlan}
                disabled={isSaving}
                onChange={(event) => {
                    const nextPlan = event.target.value as SubscriptionType;

                    if (nextPlan !== currentPlan) {
                        openDialog(nextPlan);
                    }
                }}
                className={`rounded-lg border px-2 font-semibold outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-50 ${
                    compact ? "h-8 text-xs" : "h-10 text-sm"
                } ${label.className}`}
            >
                {SUBSCRIPTION_TYPES.map((plan) => (
                    <option key={plan} value={plan}>
                        باقة {subscriptionLabel(plan).ar}
                    </option>
                ))}
            </select>

            {currentPlan !== "free" && (
                <button
                    type="button"
                    onClick={() => openDialog(currentPlan)}
                    disabled={isSaving}
                    title="تعديل تاريخ الانتهاء أو التجديد"
                    className="mt-1 block text-xs text-gray-600 underline-offset-2 hover:text-primary hover:underline"
                >
                    {currentExpiry ? `ينتهي ${formatSubscriptionDate(currentExpiry)}` : "بدون تاريخ انتهاء"}
                </button>
            )}

            {message && (
                <p className={`mt-1 flex items-center gap-1 text-xs ${message.type === "success" ? "text-green-700" : "text-red-600"}`}>
                    {message.type === "success" && <CheckCircle2 className="size-3.5" />}
                    {message.text}
                </p>
            )}

            <AlertDialog open={pendingPlan !== null} onOpenChange={(open) => !open && !isSaving && setPendingPlan(null)}>
                <AlertDialogContent dir="rtl">
                    <AlertDialogHeader className="text-right">
                        <AlertDialogTitle>
                            {pendingPlan === currentPlan ? `تجديد اشتراك «${restaurantName}»` : `تغيير باقة «${restaurantName}»`}
                        </AlertDialogTitle>
                        <AlertDialogDescription render={<div />}>
                            <div className="space-y-3 text-sm">
                                <div className="flex items-center gap-2">
                                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${label.className}`}>
                                        الحالية: {label.ar}
                                    </span>
                                    <span aria-hidden>←</span>
                                    {pendingPlan && (
                                        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${subscriptionLabel(pendingPlan).className}`}>
                                            الجديدة: {subscriptionLabel(pendingPlan).ar}
                                        </span>
                                    )}
                                </div>
                                {pendingPlan && pendingPlan !== "free" && (
                                    <div className="rounded-lg border p-3">
                                        <label htmlFor={`expires-${restaurantId}`} className="block font-semibold text-gray-900">
                                            ينتهي الاشتراك في
                                        </label>
                                        <input
                                            id={`expires-${restaurantId}`}
                                            type="date"
                                            value={expiresOn}
                                            onChange={(event) => setExpiresOn(event.target.value)}
                                            className="mt-2 h-10 w-full rounded-lg border px-3 text-sm"
                                        />
                                        <p className="mt-2 text-xs text-gray-600">
                                            يبقى الاشتراك فعّالاً حتى نهاية هذا اليوم (بتوقيت بغداد)، ثم يحصل المطعم على 3 أيام مجانية،
                                            وبعدها تصبح لوحة التحكم للعرض فقط. اترك الحقل فارغاً إذا كان الاشتراك بدون تاريخ انتهاء.
                                        </p>
                                    </div>
                                )}
                                <p>
                                    تُطبَّق حدود الباقة الجديدة فوراً. عند التخفيض تبقى بيانات المطعم الحالية كما هي، لكن
                                    لا يمكن إضافة ما يتجاوز حدود الباقة الجديدة. لا يتغير وضع المطعم (نشط/موقوف) ولا حالة
                                    الفتح والإغلاق.
                                </p>
                            </div>
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isSaving}>إلغاء</AlertDialogCancel>
                        <AlertDialogAction disabled={isSaving} onClick={confirmChange}>
                            {isSaving ? "جارٍ الحفظ..." : "تأكيد التغيير"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
