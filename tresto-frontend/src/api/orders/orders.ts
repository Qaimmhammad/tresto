import serverFetch from "../server-client";
import { MealOption } from "@/models/meal-model";
import type { OrderType } from "@/models/restaurant-account";

export type OrderItemPayload = {
  mealId: string;
  quantity: number;
  selectedOptions?: MealOption[];
};

export type CreateOrderPayload = {
  customerName: string;
  customerPhoneNumber?: string;
  address?: string;
  /** Catalog area for delivery orders. The fee is decided by the backend, never sent. */
  deliveryAreaId?: string | null;
  orderType: "pickup" | "delivery";
  description?: string;
  /** Pickup only: minutes until the customer expects to arrive. */
  arrivalMinutes?: number;
  totalPrice: number;
  promoCode?: string | null;
  items: OrderItemPayload[];
};

export type CreateDineInOrderPayload = {
  customerName: string;
  customerPhoneNumber?: string;
  promoCode?: string | null;
  description?: string;
  items: OrderItemPayload[];
};

export async function createOrder(
  branchId: string | number,
  data: CreateOrderPayload
) {
  return serverFetch<{ data: ApiOrder }>(`/branches/orders/${branchId}`, {
    method: "POST",
    body: JSON.stringify({
      customer_name: data.customerName,
      customer_phone_number: data.customerPhoneNumber || null,
      address: data.address || null,
      delivery_area_id: data.orderType === "delivery" ? data.deliveryAreaId || null : null,
      order_type: data.orderType,
      description: data.description || null,
      arrival_minutes: data.orderType === "pickup" ? data.arrivalMinutes ?? null : null,
      total_price: data.totalPrice,
      promo_code: data.promoCode || null,
      items: data.items.map((item) => ({
        meal_id: item.mealId,
        quantity: item.quantity,
        selected_options: item.selectedOptions || [],
      })),
    }),
  });
}

export async function createDineInOrder(
  tableId: string | number,
  data: CreateDineInOrderPayload
) {
  return serverFetch<{ data: ApiOrder }>(`/t/${tableId}/orders`, {
    method: "POST",
    body: JSON.stringify({
      customer_name: data.customerName,
      customer_phone_number: data.customerPhoneNumber || null,
      promo_code: data.promoCode || null,
      description: data.description || null,
      order_type: "dine_in",
      items: data.items.map((item) => ({
        meal_id: item.mealId,
        quantity: item.quantity,
        selected_options: item.selectedOptions || [],
      })),
    }),
  });
}

export type ApiOrderItem = {
  id: string;
  order_id: string;
  meal_id: string;
  meal_name: string;
  quantity: number;
  original_unit_price: number;
  discount_id: string | null;
  discount_amount: number;
  unit_price: number;
  selected_options: MealOption[] | null;
  total_price: number;
};

export type ApiOrder = {
  id: string;
  restaurant_id: string;
  branch_id: string;
  table_id: string | null;
  order_number: number;
  /** Secret token for the public order tracking page (/orders/{token}). */
  tracking_token: string;
  address: string | null;
  customer_name: string;
  customer_phone_number: string | null;
  description: string | null;
  /** Pickup only: minutes until the customer expects to arrive. */
  arrival_minutes: number | null;
  order_type: "pickup" | "delivery" | "dine_in";
  status: OrderStatus;
  subtotal: number;
  meal_discount_total: number;
  promo_code_id: string | null;
  promo_code: string | null;
  promo_discount_amount: number;
  delivery_area_id: string | null;
  /** Snapshot of the area name at order time. */
  delivery_area_name: string | null;
  delivery_fee: number;
  total_price: number;
  created_at: string;
  updated_at: string;
  items?: ApiOrderItem[];
  table?: { id: string; table_number: number } | null;
  branch?: { id: string; name: string } | null;
};

export async function getOrders(period: string | null): Promise<ApiOrder[]> {
  const endpoint = period ? `/orders/get?period=${period}` : `/orders/get`;
  const response = await serverFetch<{ data?: ApiOrder[] }>(endpoint);
  return response?.data ?? [];
}

export async function getOrder(orderId: string): Promise<ApiOrder | undefined> {
  const response = await serverFetch<{ data?: ApiOrder }>(
    `/orders/${orderId}`
  );

  return response?.data;
}

export type OrderStatus =
  | "pending"
  | "accepted"
  | "preparing"
  | "ready"
  | "delivering"
  | "completed"
  | "rejected"
  | "cancelled";

export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus
) {
  const response = await serverFetch<{ data?: ApiOrder }>(
    `/orders/${orderId}`,
    {
      method: "PATCH",
      body: JSON.stringify({
        status,
      }),
    }
  );

  return response?.data;
}

/** One cart line as the backend priced it, in the same order as the quoted items. */
export type OrderQuoteLine = {
  mealId: string;
  quantity: number;
  /** Line total before meal discounts (options included). */
  originalTotal: number;
  /** Line total after the meal discount for the chosen order type. */
  totalPrice: number;
};

export type OrderQuote = {
  items: OrderQuoteLine[];
  subtotal: number;
  mealDiscountTotal: number;
  discountedSubtotal: number;
  promoCode: string | null;
  promoDiscountAmount: number;
  deliveryFee: number;
  totalPrice: number;
};

export type QuoteOrderPayload = {
  items: OrderItemPayload[];
  promoCode?: string | null;
  customerPhoneNumber?: string | null;
  /** Both set → the quote includes the branch's delivery fee for that area. */
  branchId?: string | null;
  deliveryAreaId?: string | null;
  /** Discounts and promo codes limited to some order types only apply when it is sent. */
  orderType?: OrderType | null;
};

/**
 * Server-side price calculation (meal discounts + optional promo code) without creating an order.
 */
export async function quoteOrder(
  restaurantId: string,
  data: QuoteOrderPayload
): Promise<OrderQuote> {
  const response = await serverFetch<{
    data: {
      items?: {
        meal_id: string;
        quantity: number;
        original_unit_price: number;
        total_price: number;
      }[];
      subtotal: number;
      meal_discount_total: number;
      discounted_subtotal: number;
      promo_code: string | null;
      promo_discount_amount: number;
      delivery_fee?: number;
      total_price: number;
    };
  }>(`/restaurants/${restaurantId}/orders/quote`, {
    method: "POST",
    body: JSON.stringify({
      promo_code: data.promoCode || null,
      customer_phone_number: data.customerPhoneNumber || null,
      order_type: data.orderType ?? null,
      ...(data.branchId && data.deliveryAreaId
        ? { branch_id: data.branchId, delivery_area_id: data.deliveryAreaId }
        : {}),
      items: data.items.map((item) => ({
        meal_id: item.mealId,
        quantity: item.quantity,
        selected_options: item.selectedOptions || [],
      })),
    }),
  });

  return {
    items: (response.data.items ?? []).map((line) => ({
      mealId: line.meal_id,
      quantity: Number(line.quantity),
      originalTotal: Number(line.original_unit_price) * Number(line.quantity),
      totalPrice: Number(line.total_price),
    })),
    subtotal: Number(response.data.subtotal),
    mealDiscountTotal: Number(response.data.meal_discount_total),
    discountedSubtotal: Number(response.data.discounted_subtotal),
    promoCode: response.data.promo_code,
    promoDiscountAmount: Number(response.data.promo_discount_amount),
    deliveryFee: Number(response.data.delivery_fee ?? 0),
    totalPrice: Number(response.data.total_price),
  };
}
