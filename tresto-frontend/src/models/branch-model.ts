
import type { OrderType } from "./restaurant-account";

type Branch = {
    id: string,
    name: string,
    address: string,
    longitude: number,
    latitude: number,
    restaurantId: string,
    /** The admin's delivery switch for this branch (defaults to on). */
    delivery_available?: boolean,
    /** Order types this branch takes right now; only on the public branch list. */
    allowed_order_types?: OrderType[],
}

export default Branch;
