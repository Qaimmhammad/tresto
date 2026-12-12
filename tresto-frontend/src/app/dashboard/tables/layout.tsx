import type { ReactNode } from "react";
import { QrCode } from "lucide-react";
import { getCurrentUser } from "@/app/api/auth/user";
import { SUBSCRIPTION_TYPE_LABELS } from "@/models/restaurant-account";
import { WhatsAppSubscribeButton } from "../subscription/subscription-provider";

/**
 * Tables and QR ordering are only part of plans that include tables (the backend refuses the
 * table routes otherwise). Every /dashboard/tables page goes through this gate.
 */
export default async function TablesLayout({ children }: { children: ReactNode }) {
    const currentUser = await getCurrentUser();
    const restaurant = currentUser?.restaurant;

    if (!restaurant || restaurant.plan_features.allows_tables) {
        return <>{children}</>;
    }

    const currentPlan = restaurant.subscription?.current_plan ?? restaurant.subscription_type;
    const planLabel = SUBSCRIPTION_TYPE_LABELS[currentPlan]?.ar ?? currentPlan;

    return (
        <div className="p-6" dir="rtl">
            <div className="mx-auto max-w-md rounded-2xl border bg-white p-6 text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-100">
                    <QrCode className="h-7 w-7 text-amber-600" />
                </div>
                <h1 className="text-xl font-semibold">الطاولات والطلب عبر QR غير متاحة في باقتك</h1>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">
                    باقتك الحالية ({planLabel}) لا تشمل الطاولات ورموز QR والطلب من داخل المطعم. تواصل معنا عبر
                    واتساب للترقية إلى الباقة الاحترافية.
                </p>
                <WhatsAppSubscribeButton restaurantName={restaurant.name} className="mt-5 w-full" />
            </div>
        </div>
    );
}
