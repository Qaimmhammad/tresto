import serverFetch from "../server-client";
import type Discount from "@/models/discount-model";
import type { DiscountType } from "@/models/discount-model";
import type { OrderType } from "@/models/restaurant-account";
import { toOrderTypes } from "@/helpers/order-types";

export type DiscountPayload = {
  name: string;
  type: DiscountType;
  value: number;
  maxDiscountAmount: number | null;
  startsAt: string | null;
  endsAt: string | null;
  isActive: boolean;
  mealIds: string[];
  orderTypes: OrderType[];
};

type ApiDiscount = {
  id: string;
  name: string;
  type: DiscountType;
  value: number;
  max_discount_amount: number | null;
  starts_at: string | null;
  ends_at: string | null;
  is_active: boolean;
  order_types?: OrderType[];
  meals?: { id: string; name: string; price: number }[];
};

function mapDiscount(discount: ApiDiscount): Discount {
  return {
    id: discount.id,
    name: discount.name,
    type: discount.type,
    value: Number(discount.value),
    maxDiscountAmount: discount.max_discount_amount === null ? null : Number(discount.max_discount_amount),
    startsAt: discount.starts_at,
    endsAt: discount.ends_at,
    isActive: Boolean(discount.is_active),
    orderTypes: toOrderTypes(discount.order_types),
    meals: (discount.meals ?? []).map((meal) => ({
      id: meal.id,
      name: meal.name,
      price: Number(meal.price),
    })),
  };
}

function toRequestBody(data: DiscountPayload): string {
  return JSON.stringify({
    name: data.name,
    type: data.type,
    value: data.value,
    max_discount_amount: data.type === "percentage" ? data.maxDiscountAmount : null,
    starts_at: data.startsAt,
    ends_at: data.endsAt,
    is_active: data.isActive,
    meal_ids: data.mealIds,
    order_types: data.orderTypes,
  });
}

export async function getDiscounts(): Promise<Discount[]> {
  const response = await serverFetch<{ data: ApiDiscount[] }>("/discounts");

  return response.data.map(mapDiscount);
}

export async function createDiscount(data: DiscountPayload): Promise<Discount> {
  const response = await serverFetch<{ data: ApiDiscount }>("/discounts", {
    method: "POST",
    body: toRequestBody(data),
  });

  return mapDiscount(response.data);
}

export async function updateDiscount(
  discountId: string,
  data: DiscountPayload
): Promise<Discount> {
  const response = await serverFetch<{ data: ApiDiscount }>(`/discounts/${discountId}`, {
    method: "PUT",
    body: toRequestBody(data),
  });

  return mapDiscount(response.data);
}

export async function deleteDiscount(discountId: string): Promise<void> {
  await serverFetch(`/discounts/${discountId}`, {
    method: "DELETE",
  });
}
