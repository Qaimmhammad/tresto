"use server";

import { 
  createOrder, 
  createDineInOrder,
  type CreateDineInOrderPayload,
  type CreateOrderPayload, 
  type OrderItemPayload 
} from "@/api/orders/orders";
import { getBranches } from "@/api/branches/branches";
import { toOrderFailure, type OrderFailure } from "@/helpers/order-errors";

export type SubmitOrderResult =
  | { success: true; trackingToken: string }
  | OrderFailure;



export async function getBranchesAction(restaurantSlug: string) { 
    const response = await getBranches(restaurantSlug);
    return response ; 
}

export async function createDineInOrderAction(
    tableUlid: string | number,
    data: CreateDineInOrderPayload
): Promise<SubmitOrderResult> {
    try {
        const { data: order } = await createDineInOrder(tableUlid, data);

        return { success: true, trackingToken: order.tracking_token };
    } catch (error) {
        return toOrderFailure(error);
    }
}


export type {
    CreateOrderPayload,
    CreateDineInOrderPayload,
    OrderItemPayload,
};