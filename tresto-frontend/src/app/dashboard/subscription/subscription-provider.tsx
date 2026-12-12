"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { Crown, MessageCircle } from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { buildSubscriptionWhatsAppLink } from "@/helpers/whatsapp";
import {
    SUBSCRIPTION_TYPE_LABELS,
    type PlanFeatures,
    type PlanUsage,
    type RestaurantSubscription,
    type SubscriptionType,
} from "@/models/restaurant-account";

export type PlanLimitedResource = "meals" | "branches";

const RESOURCE_LABELS: Record<PlanLimitedResource, { plural: string; singular: string }> = {
    meals: { plural: "الوجبات", singular: "وجبة" },
    branches: { plural: "الفروع", singular: "فرع" },
};

/** Why the upgrade dialog is shown. */
type UpgradeReason =
    | { kind: "subscription" }
    | { kind: "limit"; resource: PlanLimitedResource; limit: number }
    | { kind: "feature"; feature: "tables" };

type SubscriptionContextValue = {
    /** The plan in force now (the free plan once a paid subscription and its free days have ended). */
    subscriptionType: SubscriptionType;
    /** End date and state of the paid subscription; null outside the dashboard. */
    subscription: RestaurantSubscription | null;
    features: PlanFeatures;
    usage: PlanUsage;
    restaurantName: string;
    canManage: boolean;
    /**
     * Runs `action` when the plan allows it; otherwise opens the subscribe / upgrade dialog.
     * Pass `limited` for "create" actions on plan-limited resources with the current count.
     */
    guard: (action: () => void, limited?: { resource: PlanLimitedResource; count: number }) => void;
    /** Opens the dialog directly (e.g. for a locked feature). */
    showUpgrade: (reason: UpgradeReason) => void;
    /** "12 / 30" style usage text, or null when unlimited. */
    usageLabel: (resource: PlanLimitedResource, count: number) => string | null;
};

const SubscriptionContext = createContext<SubscriptionContextValue | null>(null);

/** Fallback for pages rendered outside the dashboard layout: everything allowed, no dialog. */
const UNRESTRICTED: SubscriptionContextValue = {
    subscriptionType: "pro",
    subscription: null,
    features: { allows_management: true, allows_tables: true, meals_limit: null, branches_limit: null },
    usage: { meals: 0, branches: 0 },
    restaurantName: "",
    canManage: true,
    guard: (action) => action(),
    showUpgrade: () => {},
    usageLabel: () => null,
};

export function useSubscription(): SubscriptionContextValue {
    return useContext(SubscriptionContext) ?? UNRESTRICTED;
}

type SubscriptionProviderProps = {
    subscriptionType: SubscriptionType;
    subscription: RestaurantSubscription | null;
    features: PlanFeatures;
    usage: PlanUsage;
    restaurantName: string;
    children: ReactNode;
};

export default function SubscriptionProvider({
    subscriptionType,
    subscription,
    features,
    usage,
    restaurantName,
    children,
}: SubscriptionProviderProps) {
    const [upgradeReason, setUpgradeReason] = useState<UpgradeReason | null>(null);
    const canManage = features.allows_management;

    const limitFor = useCallback(
        (resource: PlanLimitedResource) => (resource === "meals" ? features.meals_limit : features.branches_limit),
        [features]
    );

    const guard = useCallback<SubscriptionContextValue["guard"]>(
        (action, limited) => {
            if (!canManage) {
                setUpgradeReason({ kind: "subscription" });
                return;
            }

            if (limited) {
                const limit = limitFor(limited.resource);

                if (limit !== null && limited.count >= limit) {
                    setUpgradeReason({ kind: "limit", resource: limited.resource, limit });
                    return;
                }
            }

            action();
        },
        [canManage, limitFor]
    );

    const usageLabel = useCallback<SubscriptionContextValue["usageLabel"]>(
        (resource, count) => {
            const limit = limitFor(resource);
            return limit === null ? null : `${count} / ${limit} ${RESOURCE_LABELS[resource].singular}`;
        },
        [limitFor]
    );

    const value = useMemo<SubscriptionContextValue>(
        () => ({
            subscriptionType,
            subscription,
            features,
            usage,
            restaurantName,
            canManage,
            guard,
            showUpgrade: setUpgradeReason,
            usageLabel,
        }),
        [subscriptionType, subscription, features, usage, restaurantName, canManage, guard, usageLabel]
    );

    return (
        <SubscriptionContext.Provider value={value}>
            {children}
            <UpgradeDialog
                reason={upgradeReason}
                subscriptionType={subscriptionType}
                expired={subscription?.state === "expired"}
                restaurantName={restaurantName}
                onClose={() => setUpgradeReason(null)}
            />
        </SubscriptionContext.Provider>
    );
}

export function WhatsAppSubscribeButton({ restaurantName, className = "" }: { restaurantName?: string; className?: string }) {
    return (
        <a
            href={buildSubscriptionWhatsAppLink(restaurantName)}
            target="_blank"
            rel="noreferrer"
            className={`inline-flex items-center justify-center gap-2 rounded-xl bg-[#25D366] px-5 py-3 font-semibold text-white transition hover:bg-[#1ebe5a] ${className}`}
        >
            <MessageCircle className="h-5 w-5" />
            تواصل معنا عبر واتساب للاشتراك
        </a>
    );
}

function UpgradeDialog({
    reason,
    subscriptionType,
    expired,
    restaurantName,
    onClose,
}: {
    reason: UpgradeReason | null;
    subscriptionType: SubscriptionType;
    /** The paid subscription and its free days have ended (the dashboard is read-only). */
    expired: boolean;
    restaurantName: string;
    onClose: () => void;
}) {
    const planLabel = SUBSCRIPTION_TYPE_LABELS[subscriptionType]?.ar ?? subscriptionType;

    let title = "";
    let description = "";

    if (reason?.kind === "subscription" && expired) {
        title = "انتهى اشتراكك";
        description =
            "انتهى اشتراكك وفترة التمديد المجاني، لذلك أصبحت لوحة التحكم للعرض فقط. جدّد اشتراكك عبر واتساب لتعود إلى إضافة الوجبات والفروع والعروض وتعديلها.";
    } else if (reason?.kind === "subscription") {
        title = "هذه الميزة تتطلب اشتراكاً";
        description =
            "مطعمك على الباقة المجانية، وهي للعرض فقط. لإضافة الوجبات والفروع والموظفين والعروض أو تعديلها، تواصل معنا عبر واتساب للاشتراك.";
    } else if (reason?.kind === "limit") {
        title = `وصلت إلى الحد الأقصى من ${RESOURCE_LABELS[reason.resource].plural}`;
        description = `باقتك الحالية (${planLabel}) تسمح بـ ${reason.limit} ${RESOURCE_LABELS[reason.resource].singular} كحد أقصى. تواصل معنا عبر واتساب لترقية الباقة وإضافة المزيد.`;
    } else if (reason?.kind === "feature") {
        title = "الطاولات والطلب عبر QR غير متاحة في باقتك";
        description = `باقتك الحالية (${planLabel}) لا تشمل الطاولات ورموز QR والطلب من داخل المطعم. تواصل معنا عبر واتساب للترقية إلى الباقة الاحترافية.`;
    }

    return (
        <Dialog open={reason !== null} onOpenChange={(open) => !open && onClose()}>
            <DialogContent dir="rtl" className="sm:max-w-md">
                <DialogHeader className="pr-8 text-right">
                    <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100">
                        <Crown className="h-6 w-6 text-amber-600" />
                    </div>
                    <DialogTitle>{title}</DialogTitle>
                    <DialogDescription className="leading-relaxed">{description}</DialogDescription>
                </DialogHeader>

                <WhatsAppSubscribeButton restaurantName={restaurantName} className="w-full" />
            </DialogContent>
        </Dialog>
    );
}
