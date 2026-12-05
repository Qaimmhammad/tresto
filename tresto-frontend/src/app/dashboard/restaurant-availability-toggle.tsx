"use client";

import { callAction } from "@/helpers/action-result";

import { useState } from "react";
import { Loader2, Store } from "lucide-react";
import type { CurrentRestaurant } from "@/app/api/auth/user";
import { SUBSCRIPTION_TYPE_LABELS } from "@/models/restaurant-account";
import { setRestaurantClosedAction } from "./availability-actions";

/**
 * Lets the restaurant admin temporarily stop (and resume) receiving orders.
 * The public menu stays visible while closed. Platform status (suspension) always wins.
 */
export default function RestaurantAvailabilityToggle({ restaurant: initialRestaurant }: { restaurant: CurrentRestaurant }) {
    const [restaurant, setRestaurant] = useState(initialRestaurant);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const isOpen = !restaurant.is_manually_closed;
    const blockedByPlatform = restaurant.status !== "active";

    async function toggle() {
        setIsSaving(true);
        setError(null);

        const result = await callAction(() => setRestaurantClosedAction(isOpen));

        setIsSaving(false);

        if (!result.success) {
            setError(result.message);
            return;
        }

        setRestaurant(result.restaurant);
    }

    return (
        <section className="rounded-2xl border border-gray-200/80 bg-white p-4 shadow-sm">
            <div className="flex items-center gap-4">
                <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${isOpen ? "bg-green-100" : "bg-amber-100"}`}>
                    <Store className={`h-6 w-6 ${isOpen ? "text-green-700" : "text-amber-700"}`} />
                </div>

                <div className="min-w-0 flex-1">
                    <p className="font-bold text-gray-950">
                        {isOpen ? "المطعم مفتوح ويستقبل الطلبات" : "المطعم مغلق مؤقتاً"}
                    </p>
                    <p className="text-sm text-gray-600">
                        {isOpen
                            ? "يمكنك إغلاق المطعم مؤقتاً لإيقاف الطلبات الجديدة."
                            : "القائمة ظاهرة للزبائن لكن لا يمكنهم إرسال طلبات جديدة."}
                    </p>
                </div>

                <button
                    type="button"
                    role="switch"
                    aria-checked={isOpen}
                    aria-label={isOpen ? "إغلاق المطعم مؤقتاً" : "فتح المطعم"}
                    disabled={isSaving}
                    onClick={toggle}
                    className={`relative h-7 w-12 shrink-0 rounded-full transition disabled:opacity-60 ${isOpen ? "bg-green-600" : "bg-gray-300"}`}
                >
                    {isSaving ? (
                        <Loader2 className="absolute inset-0 m-auto h-4 w-4 animate-spin text-white" />
                    ) : (
                        <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all ${isOpen ? "left-1" : "left-6"}`} />
                    )}
                </button>
            </div>

            <p className="mt-3 text-xs text-gray-500">
                الباقة الحالية: {SUBSCRIPTION_TYPE_LABELS[restaurant.subscription_type]?.ar ?? restaurant.subscription_type}
            </p>

            {blockedByPlatform && (
                <p className="mt-2 rounded-lg bg-red-50 p-2 text-sm text-red-700">
                    حساب المطعم غير نشط على المنصة حالياً، لذلك لا يستقبل الطلبات. يرجى التواصل مع الدعم.
                </p>
            )}

            {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
        </section>
    );
}
