"use server";

import { 
  createOrder, 
  createDineInOrder,
  type CreateDineInOrderPayload,
  type CreateOrderPayload, 
  type OrderItemPayload 
} from "@/api/orders/orders";
import { getBranches } from "@/api/branches/branches";
import { getBranchDeliveryAreas, type CustomerDeliveryDistrict } from "@/api/delivery-areas/delivery-areas";
import getRestaurantBySlug from "@/api/restaurant/get-restaurant-by-slug";
import type { OrderType } from "@/models/restaurant-account";
import { toOrderFailure, type OrderFailure } from "@/helpers/order-errors";

/**
 * Order types this restaurant takes right now (business type + plan, without delivery while it is
 * switched off in every branch), decided by the backend. `deliveryPaused` says delivery is normally
 * offered but temporarily off, so the checkout can say so.
 * Falls back to pickup + delivery if the restaurant cannot be loaded; the backend still validates.
 */
export async function getAllowedOrderTypesAction(
  slug: string
): Promise<{ types: OrderType[]; deliveryPaused: boolean }> {
  try {
    const { restaurant } = await getRestaurantBySlug(slug);
    return {
      types: restaurant.allowed_order_types ?? ["pickup", "delivery"],
      deliveryPaused: restaurant.delivery_paused === true,
    };
  } catch {
    return { types: ["pickup", "delivery"], deliveryPaused: false };
  }
}

export type SubmitOrderResult =
  | { success: true; trackingToken: string }
  | OrderFailure;



export async function createOrderAction(
  branchId: string | number,
  data: CreateOrderPayload
): Promise<SubmitOrderResult> {
  try {
    const { data: order } = await createOrder(branchId, data);

    return { success: true, trackingToken: order.tracking_token };
  } catch (error) {
    return toOrderFailure(error);
  }
}

/** Areas the branch delivers to, with fees decided by the backend. null when loading failed. */
export async function getDeliveryAreasAction(branchId: string): Promise<CustomerDeliveryDistrict[] | null> {
  try {
    return await getBranchDeliveryAreas(branchId);
  } catch {
    return null;
  }
}

/**
 * Delivery areas of several branches in one call, keyed by branch id (null = that branch failed).
 * Done in one Server Action because the client runs Server Actions one at a time; inside it the
 * requests run in parallel.
 */
export async function getDeliveryAreasForBranchesAction(
  branchIds: string[]
): Promise<Record<string, CustomerDeliveryDistrict[] | null>> {
  const entries = await Promise.all(
    branchIds.map(async (branchId) => [branchId, await getDeliveryAreasAction(branchId)] as const)
  );

  return Object.fromEntries(entries);
}

export async function getBranchesAction(restaurantSlug: string) { 
    const response = await getBranches(restaurantSlug);
    return response ; 
}



export type {
    CreateOrderPayload,
    CreateDineInOrderPayload,
    OrderItemPayload,
};