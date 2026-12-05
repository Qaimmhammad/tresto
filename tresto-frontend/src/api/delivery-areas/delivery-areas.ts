import "server-only";

import serverFetch from "../server-client";

/** What a customer can pick for a branch: districts with the neighborhoods it delivers to. */
export type CustomerDeliveryDistrict = {
    id: string;
    name: string;
    neighborhoods: { id: string; name: string; delivery_fee: number }[];
};

/** A branch's own setting on one area (null in the list = no setting). */
export type BranchAreaSetting = {
    is_enabled: boolean;
    delivery_fee: number | null;
};

type SettingsArea = {
    id: string;
    name: string;
    setting: BranchAreaSetting | null;
};

/** Every district with its neighborhoods and the branch's settings, for the dashboard. */
export type DeliverySettingsDistrict = SettingsArea & {
    neighborhoods: SettingsArea[];
};

/** One row sent when saving; the save replaces all of the branch's settings. */
export type DeliverySettingInput = {
    delivery_area_id: string;
    is_enabled: boolean;
    delivery_fee: number | null;
};

export async function getBranchDeliveryAreas(branchId: string): Promise<CustomerDeliveryDistrict[]> {
    const response = await serverFetch<{ data: CustomerDeliveryDistrict[] }>(
        `/branches/${encodeURIComponent(branchId)}/delivery-areas`,
        { cache: "no-store" },
    );

    return response.data;
}

export async function getBranchDeliverySettings(branchId: string): Promise<DeliverySettingsDistrict[]> {
    const response = await serverFetch<{ data: DeliverySettingsDistrict[] }>(
        `/branches/${encodeURIComponent(branchId)}/delivery-settings`,
        { cache: "no-store" },
    );

    return response.data;
}

export async function saveBranchDeliverySettings(
    branchId: string,
    areas: DeliverySettingInput[],
): Promise<DeliverySettingsDistrict[]> {
    const response = await serverFetch<{ data: DeliverySettingsDistrict[] }>(
        `/branches/${encodeURIComponent(branchId)}/delivery-settings`,
        { method: "PUT", body: JSON.stringify({ areas }) },
    );

    return response.data;
}
