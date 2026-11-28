import type { UserRole } from "@/models/user-model";

/**
 * The private channel an orders dashboard listens on for new orders:
 * admins get the whole restaurant, branch staff get their branch.
 * Must match OrderCreated::broadcastOn() and routes/channels.php in the backend.
 */
export function getOrderChannelName(
    role: UserRole | undefined,
    restaurantId: string | null | undefined,
    branchId: string | null | undefined
): string | undefined {
    if (role === "admin" && restaurantId) {
        return `restaurant.${restaurantId}`;
    }

    if (branchId) {
        return `branch.${branchId}`;
    }

    return undefined;
}
