"use client";

import { Crown } from "lucide-react";
import { useSubscription, WhatsAppSubscribeButton } from "./subscription-provider";

/**
 * Shown on every dashboard page while the restaurant is on the free (read-only) plan.
 */
export default function SubscriptionBanner() {
    const { canManage, restaurantName } = useSubscription();

    if (canManage) {
        return null;
    }

    return (
        <section dir="rtl" className="mx-4 mt-4 rounded-2xl border-2 border-amber-300 bg-amber-50 p-4 text-right shadow-sm">
            <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100">
                    <Crown className="h-6 w-6 text-amber-600" />
                </div>
                <div className="min-w-0 flex-1">
                    <p className="font-bold text-gray-950">أنت على الباقة المجانية (للعرض فقط)</p>
                    <p className="mt-1 text-sm leading-relaxed text-gray-700">
                        لإضافة الوجبات والفروع والموظفين والعروض أو تعديلها أو حذفها، تواصل معنا عبر واتساب
                        للاشتراك وتفعيل حسابك.
                    </p>
                </div>
            </div>

            <WhatsAppSubscribeButton restaurantName={restaurantName} className="mt-4 w-full" />
        </section>
    );
}
