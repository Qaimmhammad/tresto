"use server";

import { ApiError } from "@/api/server-client";
import {
    createPlatformDeliveryArea,
    deletePlatformDeliveryArea,
    getPlatformDeliveryAreas,
    movePlatformDeliveryArea,
    renamePlatformDeliveryArea,
    type PlatformDeliveryDistrict,
} from "@/api/platform-admin/delivery-areas";

/**
 * Every action returns the fresh list, so the page always shows what the server stored.
 * Errors are returned as values because Next.js hides thrown messages in production.
 */
export type AreaActionResult =
    | { success: true; data: PlatformDeliveryDistrict[] }
    | { success: false; message: string };

function toFailure(error: unknown): { success: false; message: string } {
    if (error instanceof ApiError) {
        if (error.status === 401) {
            return { success: false, message: "انتهت الجلسة. يرجى تسجيل الدخول مجدداً." };
        }

        if (error.status === 403) {
            return { success: false, message: "ليست لديك صلاحية لتنفيذ هذا الإجراء." };
        }

        if (error.status === 404) {
            return { success: false, message: "لم تعد هذه المنطقة موجودة. حدّث الصفحة." };
        }

        if (error.status === 422) {
            const errors = (error.data as { errors?: Record<string, string[]> } | null)?.errors ?? {};

            if (errors.name?.[0]?.includes("already exists")) {
                return { success: false, message: "يوجد اسم مطابق في نفس المكان." };
            }

            return { success: false, message: "الاسم مطلوب ويجب ألا يزيد عن 100 حرف." };
        }
    }

    return { success: false, message: "حدث خطأ غير متوقع. حاول مرة أخرى." };
}

async function run(action: () => Promise<unknown>): Promise<AreaActionResult> {
    try {
        await action();
        return { success: true, data: await getPlatformDeliveryAreas() };
    } catch (error) {
        return toFailure(error);
    }
}

export async function createAreaAction(name: string, parentId: string | null): Promise<AreaActionResult> {
    return run(() => createPlatformDeliveryArea(name, parentId));
}

export async function renameAreaAction(id: string, name: string): Promise<AreaActionResult> {
    return run(() => renamePlatformDeliveryArea(id, name));
}

export async function moveAreaAction(id: string, direction: "up" | "down"): Promise<AreaActionResult> {
    return run(() => movePlatformDeliveryArea(id, direction));
}

export async function deleteAreaAction(id: string): Promise<AreaActionResult> {
    return run(() => deletePlatformDeliveryArea(id));
}
