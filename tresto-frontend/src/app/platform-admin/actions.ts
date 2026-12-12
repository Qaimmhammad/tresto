"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ApiError } from "@/api/server-client";
import {
    createPlatformRestaurant,
    CreatePlatformRestaurantPayload,
    deletePlatformRestaurant,
    platformLogin,
    platformLogout,
    resetPlatformRestaurantAdminPassword,
    updatePlatformRestaurant,
    UpdatePlatformRestaurantPayload,
    updatePlatformRestaurantStatus,
    updatePlatformRestaurantSubscription,
} from "@/api/platform-admin/platform-admin";
import {
    PLATFORM_COOKIE_PATH,
    PLATFORM_TOKEN_COOKIE,
} from "@/api/platform-admin/platform-fetch";
import type { PlanFeatures, PlanUsage, RestaurantStatus, SubscriptionType } from "@/models/restaurant-account";

export type PlatformActionResult<T = null> =
    | { success: true; data: T }
    | { success: false; message: string };

const FIELD_ERRORS: Record<string, string> = {
    "restaurant.name": "اسم المطعم مطلوب ويجب أن يكون بين 3 و 50 حرفاً.",
    name: "اسم المطعم مطلوب ويجب أن يكون بين 3 و 50 حرفاً.",
    "admin.name": "اسم المدير مطلوب ويجب أن يكون بين 3 و 50 حرفاً.",
    "admin.user_name": "اسم المستخدم مطلوب (3 إلى 50 حرفاً) ويجب ألا يكون مستخدماً من قبل.",
    "admin.password": "كلمة المرور يجب ألا تقل عن 8 أحرف.",
    confirm_slug: "النص المدخل لا يطابق رابط المطعم.",
};

/**
 * Turns API errors into Arabic messages. Errors are returned as values because
 * Next.js hides thrown error messages in production.
 */
function toFailure(error: unknown): { success: false; message: string } {
    if (error instanceof ApiError) {
        if (error.status === 401) {
            return { success: false, message: "انتهت الجلسة. يرجى تسجيل الدخول مجدداً." };
        }

        if (error.status === 403) {
            return { success: false, message: "ليست لديك صلاحية لتنفيذ هذا الإجراء." };
        }

        if (error.status === 404) {
            return { success: false, message: "لم يتم العثور على المطعم أو الحساب المطلوب." };
        }

        if (error.status === 422) {
            const errors = (error.data as { errors?: Record<string, string[]> } | null)?.errors ?? {};
            const field = Object.keys(errors)[0];

            return {
                success: false,
                message: (field && FIELD_ERRORS[field]) || "يرجى التحقق من البيانات المدخلة.",
            };
        }
    }

    return { success: false, message: "حدث خطأ غير متوقع. حاول مرة أخرى." };
}

export async function platformLoginAction(
    userName: string,
    password: string
): Promise<PlatformActionResult> {
    try {
        const { token, expires_at } = await platformLogin(userName, password);
        const cookieStore = await cookies();

        cookieStore.set(PLATFORM_TOKEN_COOKIE, token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "strict",
            path: PLATFORM_COOKIE_PATH,
            expires: new Date(expires_at),
        });

        return { success: true, data: null };
    } catch (error) {
        if (error instanceof ApiError && error.status === 429) {
            return { success: false, message: "محاولات كثيرة. يرجى الانتظار دقيقة ثم المحاولة مجدداً." };
        }

        if (error instanceof ApiError && (error.status === 401 || error.status === 422)) {
            return { success: false, message: "اسم المستخدم أو كلمة المرور غير صحيحة." };
        }

        return toFailure(error);
    }
}

export async function platformLogoutAction(): Promise<void> {
    try {
        await platformLogout();
    } catch {
        // The token may already be expired; the cookie is removed either way.
    }

    const cookieStore = await cookies();
    cookieStore.set(PLATFORM_TOKEN_COOKIE, "", { path: PLATFORM_COOKIE_PATH, maxAge: 0 });

    redirect("/platform-admin/login");
}

export async function createRestaurantAction(
    payload: CreatePlatformRestaurantPayload
): Promise<PlatformActionResult<{ id: string; userName: string; generatedPassword: string | null }>> {
    try {
        const result = await createPlatformRestaurant(payload);

        return {
            success: true,
            data: {
                id: result.restaurant.id,
                userName: result.admin.user_name,
                generatedPassword: result.generated_password,
            },
        };
    } catch (error) {
        return toFailure(error);
    }
}

export async function updateRestaurantAction(
    id: string,
    payload: UpdatePlatformRestaurantPayload
): Promise<PlatformActionResult> {
    try {
        await updatePlatformRestaurant(id, payload);
        return { success: true, data: null };
    } catch (error) {
        return toFailure(error);
    }
}

export async function updateRestaurantStatusAction(
    id: string,
    status: RestaurantStatus
): Promise<PlatformActionResult> {
    try {
        await updatePlatformRestaurantStatus(id, status);
        return { success: true, data: null };
    } catch (error) {
        return toFailure(error);
    }
}

export async function updateRestaurantSubscriptionAction(
    id: string,
    subscriptionType: SubscriptionType,
    expiresOn: string | null = null
): Promise<
    PlatformActionResult<{
        subscriptionType: SubscriptionType;
        subscriptionExpiresAt: string | null;
        planFeatures: PlanFeatures;
        planUsage: PlanUsage;
    }>
> {
    try {
        const result = await updatePlatformRestaurantSubscription(id, subscriptionType, expiresOn);

        return {
            success: true,
            data: {
                subscriptionType: result.restaurant.subscription_type,
                subscriptionExpiresAt: result.restaurant.subscription_expires_at,
                planFeatures: result.restaurant.plan_features,
                planUsage: result.plan_usage,
            },
        };
    } catch (error) {
        return toFailure(error);
    }
}

export async function resetAdminPasswordAction(
    id: string,
    userId?: string
): Promise<PlatformActionResult<{ userName: string; password: string }>> {
    try {
        const result = await resetPlatformRestaurantAdminPassword(id, userId);
        return { success: true, data: { userName: result.user_name, password: result.password } };
    } catch (error) {
        return toFailure(error);
    }
}

export async function deleteRestaurantAction(
    id: string,
    confirmSlug: string
): Promise<PlatformActionResult> {
    try {
        await deletePlatformRestaurant(id, confirmSlug);
        return { success: true, data: null };
    } catch (error) {
        return toFailure(error);
    }
}
