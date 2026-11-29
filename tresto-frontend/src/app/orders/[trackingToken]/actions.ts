"use server";

import { getTrackedOrder, type TrackedOrder } from "@/api/orders/order-tracking";

/**
 * Re-reads the order for the tracking page (after reconnecting, when the tab becomes
 * visible again, or as a slow fallback when the live connection is down).
 */
export async function refreshTrackedOrderAction(trackingToken: string): Promise<TrackedOrder | null> {
    try {
        return await getTrackedOrder(trackingToken);
    } catch {
        return null;
    }
}
