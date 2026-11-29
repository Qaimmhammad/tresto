"use server";

import { ApiError } from "@/api/server-client";
import serverFetch from "@/api/server-client";
import type Branch from "@/models/branch-model";
import {
    getBranchDeliverySettings,
    removeBranchDeliverySetting,
    saveBranchDeliverySetting,
    type AdminDeliveryArea,
} from "@/api/delivery-areas/delivery-areas";

export type DeliveryActionResult = { success: true } | { success: false; message: string };

function toMessage(error: unknown): string {
    if (error instanceof ApiError) {
        if (error.status === 403) {
            // Plan refusals already carry an Arabic message from serverFetch.
            const code = (error.data as { code?: string } | null)?.code;
            return code ? error.message : "ليس لديك صلاحية لإدارة مناطق التوصيل لهذا الفرع.";
        }

        if (error.status === 422) {
            return "يرجى التحقق من أجور التوصيل (رقم صحيح بالدينار، 0 أو أكثر).";
        }
    }

    return "حدث خطأ أثناء حفظ الإعدادات. حاول مرة أخرى.";
}

export async function getDashboardBranchesAction(): Promise<Branch[]> {
    return serverFetch<Branch[]>("/branches");
}

export async function getDeliverySettingsAction(branchId: string): Promise<AdminDeliveryArea[] | null> {
    try {
        return await getBranchDeliverySettings(branchId);
    } catch {
        return null;
    }
}

export async function saveDeliverySettingAction(
    branchId: string,
    areaId: string,
    setting: { isEnabled: boolean; deliveryFee?: number },
): Promise<DeliveryActionResult> {
    try {
        await saveBranchDeliverySetting(branchId, areaId, setting);
        return { success: true };
    } catch (error) {
        return { success: false, message: toMessage(error) };
    }
}

export async function removeDeliverySettingAction(branchId: string, areaId: string): Promise<DeliveryActionResult> {
    try {
        await removeBranchDeliverySetting(branchId, areaId);
        return { success: true };
    } catch (error) {
        return { success: false, message: toMessage(error) };
    }
}
