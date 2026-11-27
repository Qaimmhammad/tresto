"use server";

import serverFetch from "@/api/server-client";
import type { CurrentRestaurant } from "@/app/api/auth/user";

export type AvailabilityActionResult =
    | { success: true; restaurant: CurrentRestaurant }
    | { success: false; message: string };

/**
 * Restaurant admin's manual temporary open/close switch.
 * It never changes the platform status or the subscription.
 */
export async function setRestaurantClosedAction(closed: boolean): Promise<AvailabilityActionResult> {
    try {
        const restaurant = await serverFetch<CurrentRestaurant>("/restaurant/availability", {
            method: "PATCH",
            body: JSON.stringify({ is_manually_closed: closed }),
        });

        return { success: true, restaurant };
    } catch {
        return { success: false, message: "تعذر تحديث حالة المطعم. حاول مرة أخرى." };
    }
}
