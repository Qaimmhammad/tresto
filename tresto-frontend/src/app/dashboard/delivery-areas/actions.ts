"use server";

import { ApiError } from "@/api/server-client";
import serverFetch from "@/api/server-client";
import type Branch from "@/models/branch-model";
import {
    getBranchDeliverySettings,
    saveBranchDeliverySettings,
    type DeliverySettingInput,
    type DeliverySettingsDistrict,
} from "@/api/delivery-areas/delivery-areas";

export type DeliverySaveResult =
    | { success: true; data: DeliverySettingsDistrict[] }
    | { success: false; message: string };

export async function getDashboardBranchesAction(): Promise<Branch[]> {
    return serverFetch<Branch[]>("/branches");
}

/** null when loading failed (or the user may not manage this branch). */
export async function getDeliverySettingsAction(branchId: string): Promise<DeliverySettingsDistrict[] | null> {
    try {
        return await getBranchDeliverySettings(branchId);
    } catch {
        return null;
    }
}

export async function saveDeliverySettingsAction(
    branchId: string,
    areas: DeliverySettingInput[],
): Promise<DeliverySaveResult> {
    try {
        return { success: true, data: await saveBranchDeliverySettings(branchId, areas) };
    } catch (error) {
        if (error instanceof ApiError && error.status === 403) {
            return { success: false, message: "مدير المطعم فقط يمكنه تعديل مناطق التوصيل." };
        }

        if (error instanceof ApiError && error.status === 422) {
            return { success: false, message: "تحقق من الأسعار: كل منطقة مفعّلة تحتاج سعراً (0 أو أكثر، حتى مليون دينار)." };
        }

        return { success: false, message: "تعذر حفظ مناطق التوصيل. حاول مرة أخرى." };
    }
}
