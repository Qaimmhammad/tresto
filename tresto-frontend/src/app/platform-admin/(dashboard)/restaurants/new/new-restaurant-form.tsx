"use client";

import { callAction } from "@/helpers/action-result";

import { useState } from "react";
import Link from "next/link";
import { Copy } from "lucide-react";
import { BUSINESS_TYPES, DEFAULT_BUSINESS_TYPE, type BusinessType } from "@/models/business-type";
import {
    RESTAURANT_STATUSES,
    SUBSCRIPTION_TYPES,
    type RestaurantStatus,
    type SubscriptionType,
} from "@/models/restaurant-account";
import { createRestaurantAction } from "../../../actions";
import { businessTypeLabel, inputClassName, statusLabel, subscriptionLabel } from "../../../platform-helpers";

type CreatedRestaurant = { id: string; userName: string; generatedPassword: string | null };

export default function NewRestaurantForm() {
    const [name, setName] = useState("");
    const [businessType, setBusinessType] = useState<BusinessType>(DEFAULT_BUSINESS_TYPE);
    const [subscriptionType, setSubscriptionType] = useState<SubscriptionType>("free");
    const [status, setStatus] = useState<RestaurantStatus>("active");
    const [adminName, setAdminName] = useState("");
    const [adminUserName, setAdminUserName] = useState("");
    const [adminPassword, setAdminPassword] = useState("");
    const [primaryColor, setPrimaryColor] = useState("#B42318");
    const [error, setError] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [created, setCreated] = useState<CreatedRestaurant | null>(null);
    const [copied, setCopied] = useState(false);

    async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();
        setIsSaving(true);
        setError(null);

        const result = await callAction(() => createRestaurantAction({
            restaurant: {
                name: name.trim(),
                business_type: businessType,
                subscription_type: subscriptionType,
                status,
            },
            admin: {
                name: adminName.trim(),
                user_name: adminUserName.trim(),
                password: adminPassword || null,
            },
            settings: { title: name.trim(), primary_color: primaryColor },
        }));

        setIsSaving(false);

        if (!result.success) {
            setError(result.message);
            return;
        }

        setCreated(result.data);
    }

    if (created) {
        return (
            <div className="space-y-4 rounded-2xl border bg-white p-6">
                <p className="text-lg font-semibold text-green-700">تم إنشاء المطعم بنجاح.</p>
                <p className="text-sm">
                    اسم مستخدم المدير:{" "}
                    <span className="font-mono" dir="ltr">{created.userName}</span>
                </p>

                {created.generatedPassword && (
                    <div className="space-y-2">
                        <p className="text-sm">كلمة المرور المُنشأة (احفظها الآن، لن تظهر مرة أخرى):</p>
                        <div className="flex items-center gap-2">
                            <code className="flex-1 rounded-lg bg-gray-100 px-3 py-2 font-mono text-sm" dir="ltr">
                                {created.generatedPassword}
                            </code>
                            <button
                                type="button"
                                onClick={async () => {
                                    await navigator.clipboard.writeText(created.generatedPassword ?? "");
                                    setCopied(true);
                                }}
                                className="flex items-center gap-1 rounded-lg border px-3 py-2 text-xs"
                            >
                                <Copy className="size-3.5" />
                                {copied ? "تم النسخ" : "نسخ"}
                            </button>
                        </div>
                    </div>
                )}

                <Link
                    href={`/platform-admin/restaurants/${created.id}`}
                    className="inline-block rounded-[10px] bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground"
                >
                    عرض المطعم
                </Link>
            </div>
        );
    }

    return (
        <form onSubmit={handleSubmit} className="space-y-6 rounded-2xl border bg-white p-6">
            <fieldset className="space-y-4">
                <legend className="mb-2 font-semibold">بيانات المطعم</legend>

                <label className="block space-y-1.5 text-sm">
                    <span className="font-semibold">اسم المطعم</span>
                    <input value={name} onChange={(event) => setName(event.target.value)} className={inputClassName} required minLength={3} maxLength={50} />
                </label>

                <div className="grid gap-4 sm:grid-cols-3">
                    <label className="block space-y-1.5 text-sm">
                        <span className="font-semibold">نوع النشاط</span>
                        <select value={businessType} onChange={(event) => setBusinessType(event.target.value as BusinessType)} className={inputClassName}>
                            {BUSINESS_TYPES.map((type) => (
                                <option key={type} value={type}>{businessTypeLabel(type).ar}</option>
                            ))}
                        </select>
                    </label>

                    <label className="block space-y-1.5 text-sm">
                        <span className="font-semibold">الباقة</span>
                        <select value={subscriptionType} onChange={(event) => setSubscriptionType(event.target.value as SubscriptionType)} className={inputClassName}>
                            {SUBSCRIPTION_TYPES.map((type) => (
                                <option key={type} value={type}>{subscriptionLabel(type).ar}</option>
                            ))}
                        </select>
                    </label>

                    <label className="block space-y-1.5 text-sm">
                        <span className="font-semibold">الحالة</span>
                        <select value={status} onChange={(event) => setStatus(event.target.value as RestaurantStatus)} className={inputClassName}>
                            {RESTAURANT_STATUSES.map((option) => (
                                <option key={option} value={option}>{statusLabel(option).ar}</option>
                            ))}
                        </select>
                    </label>
                </div>

                <label className="flex items-center gap-3 text-sm">
                    <span className="font-semibold">اللون الأساسي</span>
                    <input type="color" value={primaryColor} onChange={(event) => setPrimaryColor(event.target.value)} className="h-9 w-14 cursor-pointer rounded border" />
                </label>
            </fieldset>

            <fieldset className="space-y-4">
                <legend className="mb-2 font-semibold">حساب مدير المطعم</legend>

                <div className="grid gap-4 sm:grid-cols-2">
                    <label className="block space-y-1.5 text-sm">
                        <span className="font-semibold">الاسم</span>
                        <input value={adminName} onChange={(event) => setAdminName(event.target.value)} className={inputClassName} required minLength={3} maxLength={50} />
                    </label>

                    <label className="block space-y-1.5 text-sm">
                        <span className="font-semibold">اسم المستخدم</span>
                        <input value={adminUserName} onChange={(event) => setAdminUserName(event.target.value)} className={inputClassName} dir="ltr" required minLength={3} maxLength={50} autoComplete="off" />
                    </label>
                </div>

                <label className="block space-y-1.5 text-sm">
                    <span className="font-semibold">كلمة المرور (اتركها فارغة لإنشاء كلمة مرور قوية تلقائياً)</span>
                    <input type="password" value={adminPassword} onChange={(event) => setAdminPassword(event.target.value)} className={inputClassName} dir="ltr" minLength={8} autoComplete="new-password" />
                </label>
            </fieldset>

            {error && <p className="text-sm text-red-600">{error}</p>}

            <button type="submit" disabled={isSaving} className="h-11 w-full rounded-[10px] bg-primary font-semibold text-primary-foreground transition hover:bg-[#9a1e14] disabled:opacity-50">
                {isSaving ? "جارٍ الإنشاء..." : "إنشاء المطعم"}
            </button>
        </form>
    );
}
