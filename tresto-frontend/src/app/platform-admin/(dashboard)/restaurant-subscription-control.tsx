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

type RestaurantSubscriptionControlProps = {
    restaurantId: string;
    restaurantName: string;
    subscriptionType: SubscriptionType;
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
    compact = false,
}: RestaurantSubscriptionControlProps) {
    const router = useRouter();
    // The plan just saved here, shown until router.refresh() brings the same value from the server.
    const [savedPlan, setSavedPlan] = useState<SubscriptionType | null>(null);
    const currentPlan = savedPlan ?? subscriptionType;
    const [pendingPlan, setPendingPlan] = useState<SubscriptionType | null>(null);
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

        const result = await callAction(() => updateRestaurantSubscriptionAction(restaurantId, pendingPlan));

        setIsSaving(false);
        setPendingPlan(null);

        if (!result.success) {
            setMessage({ type: "error", text: result.message });
            return;
        }

        setSavedPlan(result.data.subscriptionType);
        setMessage({ type: "success", text: `تم تغيير الباقة إلى «${subscriptionLabel(result.data.subscriptionType).ar}».` });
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
                        setPendingPlan(nextPlan);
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

            {message && (
                <p className={`mt-1 flex items-center gap-1 text-xs ${message.type === "success" ? "text-green-700" : "text-red-600"}`}>
                    {message.type === "success" && <CheckCircle2 className="size-3.5" />}
                    {message.text}
                </p>
            )}

            <AlertDialog open={pendingPlan !== null} onOpenChange={(open) => !open && !isSaving && setPendingPlan(null)}>
                <AlertDialogContent dir="rtl">
                    <AlertDialogHeader className="text-right">
                        <AlertDialogTitle>تغيير باقة «{restaurantName}»</AlertDialogTitle>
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
