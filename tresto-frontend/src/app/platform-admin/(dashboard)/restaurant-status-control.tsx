"use client";

import { callAction } from "@/helpers/action-result";

import { useState } from "react";
import { useRouter } from "next/navigation";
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
import { RESTAURANT_STATUSES, type RestaurantStatus } from "@/models/restaurant-account";
import { updateRestaurantStatusAction } from "../actions";
import { statusLabel } from "../platform-helpers";

type RestaurantStatusControlProps = {
    restaurantId: string;
    restaurantName: string;
    status: RestaurantStatus;
    compact?: boolean;
};

/**
 * Platform status selector. Moving away from "active" asks for confirmation because it
 * stops orders and signs the restaurant's staff out.
 */
export default function RestaurantStatusControl({
    restaurantId,
    restaurantName,
    status,
    compact = false,
}: RestaurantStatusControlProps) {
    const router = useRouter();
    const [pendingStatus, setPendingStatus] = useState<RestaurantStatus | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function save(nextStatus: RestaurantStatus) {
        setIsSaving(true);
        setError(null);

        const result = await callAction(() => updateRestaurantStatusAction(restaurantId, nextStatus));

        setIsSaving(false);
        setPendingStatus(null);

        if (!result.success) {
            setError(result.message);
            return;
        }

        router.refresh();
    }

    function handleChange(nextStatus: RestaurantStatus) {
        if (nextStatus === status) {
            return;
        }

        if (nextStatus === "active") {
            void save(nextStatus);
            return;
        }

        setPendingStatus(nextStatus);
    }

    return (
        <div>
            <select
                aria-label="حالة المطعم"
                value={status}
                disabled={isSaving}
                onChange={(event) => handleChange(event.target.value as RestaurantStatus)}
                className={`rounded-lg border px-2 font-semibold outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-50 ${
                    compact ? "h-8 text-xs" : "h-10 text-sm"
                } ${statusLabel(status).className}`}
            >
                {RESTAURANT_STATUSES.map((option) => (
                    <option key={option} value={option}>
                        {statusLabel(option).ar}
                    </option>
                ))}
            </select>

            {error && <p className="mt-1 text-xs text-red-600">{error}</p>}

            <AlertDialog open={pendingStatus !== null} onOpenChange={(open) => !open && setPendingStatus(null)}>
                <AlertDialogContent dir="rtl">
                    <AlertDialogHeader className="text-right">
                        <AlertDialogTitle>
                            تغيير حالة «{restaurantName}» إلى «{pendingStatus ? statusLabel(pendingStatus).ar : ""}»؟
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            سيتوقف المطعم عن استقبال الطلبات فوراً، وسيتم تسجيل خروج جميع موظفيه ولن يتمكنوا
                            من الدخول حتى تتم إعادة تفعيله. تبقى قائمة الطعام والبيانات محفوظة.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={isSaving}>إلغاء</AlertDialogCancel>
                        <AlertDialogAction
                            disabled={isSaving}
                            onClick={() => pendingStatus && save(pendingStatus)}
                            className="bg-red-600 text-white hover:bg-red-700"
                        >
                            {isSaving ? "جارٍ الحفظ..." : "تأكيد"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>
    );
}
