import "server-only";

import serverFetch from "../server-client";

export type DeliveryAreaType =
    | "governorate"
    | "district"
    | "subdistrict"
    | "city"
    | "neighborhood"
    | "locality";

type DeliveryAreaBase = {
    id: string;
    name_ar: string;
    name_en: string | null;
    type: DeliveryAreaType;
};

/** What a customer can pick for a branch. Leaves (no children) carry their delivery fee. */
export type CustomerDeliveryArea = DeliveryAreaBase & {
    delivery_fee: number | null;
    children: CustomerDeliveryArea[];
};

/** One catalog area in the dashboard, with the branch's explicit setting and the effective result. */
export type AdminDeliveryArea = DeliveryAreaBase & {
    selectable: boolean;
    setting: { is_enabled: boolean; delivery_fee: number } | null;
    effective: {
        is_enabled: boolean;
        delivery_fee: number;
        /** null → the setting is on this area itself. */
        inherited_from: { id: string; name_ar: string } | null;
    } | null;
    children: AdminDeliveryArea[];
};

export async function getBranchDeliveryAreas(branchId: string): Promise<CustomerDeliveryArea[]> {
    const response = await serverFetch<{ data: CustomerDeliveryArea[] }>(
        `/branches/${encodeURIComponent(branchId)}/delivery-areas`,
        { cache: "no-store" },
    );

    return response.data;
}

export async function getBranchDeliverySettings(branchId: string): Promise<AdminDeliveryArea[]> {
    const response = await serverFetch<{ data: AdminDeliveryArea[] }>(
        `/branches/${encodeURIComponent(branchId)}/delivery-settings`,
        { cache: "no-store" },
    );

    return response.data;
}

export async function saveBranchDeliverySetting(
    branchId: string,
    areaId: string,
    setting: { isEnabled: boolean; deliveryFee?: number },
): Promise<void> {
    await serverFetch(
        `/branches/${encodeURIComponent(branchId)}/delivery-settings/${encodeURIComponent(areaId)}`,
        {
            method: "PUT",
            body: JSON.stringify({
                is_enabled: setting.isEnabled,
                delivery_fee: setting.isEnabled ? setting.deliveryFee : null,
            }),
        },
    );
}

export async function removeBranchDeliverySetting(branchId: string, areaId: string): Promise<void> {
    await serverFetch(
        `/branches/${encodeURIComponent(branchId)}/delivery-settings/${encodeURIComponent(areaId)}`,
        { method: "DELETE" },
    );
}
