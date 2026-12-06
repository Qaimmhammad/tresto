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
        <div className="mx-auto max-w-[1192px] px-4 pt-6 sm:px-6 lg:px-8 print:hidden"><section dir="rtl" className="rounded-2xl border border-[#f0d9a8] bg-ui-upload-bg p-5 text-right">
            <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100">
                    <Crown className="h-6 w-6 text-amber-600" />
                </div>
                <div className="min-w-0 flex-1">
                    <p className="font-semibold text-gray-950">أنت على الباقة المجانية (للعرض فقط)</p>
                    <p className="mt-1 text-sm leading-relaxed text-gray-700">
                        لإضافة الوجبات والفروع والموظفين والعروض أو تعديلها أو حذفها، تواصل معنا عبر واتساب
                        للاشتراك وتفعيل حسابك.
                    </p>
                </div>
            </div>

            <WhatsAppSubscribeButton restaurantName={restaurantName} className="mt-4 w-full" />
        </section></div>
    );
}
