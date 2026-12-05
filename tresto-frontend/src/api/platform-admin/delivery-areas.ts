import "server-only";

import platformFetch from "./platform-fetch";

export type PlatformDeliveryArea = {
    id: string;
    parent_id: string | null;
    name: string;
    sort_order: number;
};

export type PlatformDeliveryDistrict = PlatformDeliveryArea & {
    neighborhoods: PlatformDeliveryArea[];
};

export async function getPlatformDeliveryAreas(): Promise<PlatformDeliveryDistrict[]> {
    return (await platformFetch<{ data: PlatformDeliveryDistrict[] }>("/delivery-areas")).data;
}

/** parentId null → a new district; otherwise a neighborhood of that district. */
export async function createPlatformDeliveryArea(name: string, parentId: string | null): Promise<PlatformDeliveryArea> {
    return (
        await platformFetch<{ data: PlatformDeliveryArea }>("/delivery-areas", {
            method: "POST",
            body: JSON.stringify({ name, parent_id: parentId }),
        })
    ).data;
}

export async function renamePlatformDeliveryArea(id: string, name: string): Promise<PlatformDeliveryArea> {
    return (
        await platformFetch<{ data: PlatformDeliveryArea }>(`/delivery-areas/${encodeURIComponent(id)}`, {
            method: "PATCH",
            body: JSON.stringify({ name }),
        })
    ).data;
}

export async function movePlatformDeliveryArea(id: string, direction: "up" | "down"): Promise<void> {
    await platformFetch(`/delivery-areas/${encodeURIComponent(id)}/move`, {
        method: "POST",
        body: JSON.stringify({ direction }),
    });
}

export async function deletePlatformDeliveryArea(id: string): Promise<void> {
    await platformFetch(`/delivery-areas/${encodeURIComponent(id)}`, { method: "DELETE" });
}
