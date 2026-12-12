import type { SubscriptionType } from "@/models/restaurant-account";

export type PaidPlan = {
    id: Exclude<SubscriptionType, "free">;
    name: string;
    /** Monthly price in Iraqi dinars, formatted. */
    price: string;
    description: string;
    features: string[];
    unavailable: string[];
    featured: boolean;
};

/**
 * The paid plans as sold on the pricing page and the dashboard subscription page.
 * The limits themselves are enforced by the backend (SubscriptionType enum); keep the wording in step.
 * The featured plan comes first so it sits on the right in the Arabic reading order.
 */
export const PAID_PLANS: PaidPlan[] = [
    {
        id: "pro",
        name: "Pro",
        price: "69,000",
        description: "للمطاعم التي تحتاج إلى إدارة أكثر تقدماً ومرونة.",
        features: [
            "جميع مميزات الباقة الأساسية",
            "وجبات غير محدودة",
            "إدارة حتى 3 فروع",
            "إدارة الطاولات",
            "رموز QR للطاولات",
            "إدارة الطلبات عبر الفروع",
        ],
        unavailable: [],
        featured: true,
    },
    {
        id: "basic",
        name: "الباقة الأساسية",
        price: "49,000",
        description: "للمطاعم التي تحتاج إلى الأدوات الأساسية لإدارة أعمالها.",
        features: [
            "إدارة قائمة الطعام",
            "استقبال وإدارة الطلبات",
            "صفحة إلكترونية للمطعم",
            "لوحة تحكم متكاملة",
            "فرع واحد",
            "حد أقصى 30 وجبة",
        ],
        unavailable: [
            "إدارة الطاولات",
            "رموز QR",
            "الفروع المتعددة",
            "وجبات غير محدودة",
        ],
        featured: false,
    },
];
