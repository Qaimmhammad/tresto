import serverFetch from "../server-client";
import type PromoCode from "@/models/promo-code-model";
import type { DiscountType } from "@/models/discount-model";
import type { OrderType } from "@/models/restaurant-account";
import { toOrderTypes } from "@/helpers/order-types";

export type PromoCodePayload = {
  code: string;
  type: DiscountType;
  value: number;
  maxDiscountAmount: number | null;
  minOrderAmount: number | null;
  usageLimit: number | null;
  usageLimitPerCustomer: number | null;
  expiresAt: string | null;
  isActive: boolean;
  orderTypes: OrderType[];
};

type ApiPromoCode = {
  id: string;
  code: string;
  type: DiscountType;
  value: number;
  max_discount_amount: number | null;
  min_order_amount: number | null;
  usage_limit: number | null;
  usage_limit_per_customer: number | null;
  used_count?: number;
  expires_at: string | null;
  is_active: boolean;
  order_types?: OrderType[];
};

function toNullableNumber(value: number | null): number | null {
  return value === null ? null : Number(value);
}

function mapPromoCode(promoCode: ApiPromoCode): PromoCode {
  return {
    id: promoCode.id,
    code: promoCode.code,
    type: promoCode.type,
    value: Number(promoCode.value),
    maxDiscountAmount: toNullableNumber(promoCode.max_discount_amount),
    minOrderAmount: toNullableNumber(promoCode.min_order_amount),
    usageLimit: toNullableNumber(promoCode.usage_limit),
    usageLimitPerCustomer: toNullableNumber(promoCode.usage_limit_per_customer),
    usedCount: promoCode.used_count ?? 0,
    expiresAt: promoCode.expires_at,
    isActive: Boolean(promoCode.is_active),
    orderTypes: toOrderTypes(promoCode.order_types),
  };
}

function toRequestBody(data: PromoCodePayload): string {
  return JSON.stringify({
    code: data.code,
    type: data.type,
    value: data.value,
    max_discount_amount: data.type === "percentage" ? data.maxDiscountAmount : null,
    min_order_amount: data.minOrderAmount,
    usage_limit: data.usageLimit,
    usage_limit_per_customer: data.usageLimitPerCustomer,
    expires_at: data.expiresAt,
    is_active: data.isActive,
    order_types: data.orderTypes,
  });
}

export async function getPromoCodes(): Promise<PromoCode[]> {
  const response = await serverFetch<{ data: ApiPromoCode[] }>("/promo-codes");

  return response.data.map(mapPromoCode);
}

export async function createPromoCode(data: PromoCodePayload): Promise<PromoCode> {
  const response = await serverFetch<{ data: ApiPromoCode }>("/promo-codes", {
    method: "POST",
    body: toRequestBody(data),
  });

  return mapPromoCode(response.data);
}

export async function updatePromoCode(
  promoCodeId: string,
  data: PromoCodePayload
): Promise<PromoCode> {
  const response = await serverFetch<{ data: ApiPromoCode }>(`/promo-codes/${promoCodeId}`, {
    method: "PUT",
    body: toRequestBody(data),
  });

  return mapPromoCode(response.data);
}

export async function deletePromoCode(promoCodeId: string): Promise<void> {
  await serverFetch(`/promo-codes/${promoCodeId}`, {
    method: "DELETE",
  });
}
