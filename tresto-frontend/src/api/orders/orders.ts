import serverFetch from "../server-client";
import { MealOption } from "@/models/meal-model";

export type OrderItemPayload = {
  mealId: string;
  quantity: number;
  selectedOptions?: MealOption[];
};

export type CreateOrderPayload = {
  customerName: string;
  customerPhoneNumber?: string;
  address?: string;
  orderType: "pickup" | "delivery";
  description?: string;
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
  console.log(`the branch id is : ${branchId}`);
  return serverFetch(`/branches/orders/${branchId}`, {
    method: "POST",
    body: JSON.stringify({
      customer_name: data.customerName,
      customer_phone_number: data.customerPhoneNumber || null,
      address: data.address || null,
      order_type: data.orderType,
      description: data.description || null,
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
  return serverFetch(`/t/${tableId}/orders`, {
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
  address: string | null;
  customer_name: string;
  customer_phone_number: string | null;
  description: string | null;
  order_type: "pickup" | "delivery" | "dine_in";
  status: OrderStatus;
  subtotal: number;
  meal_discount_total: number;
  promo_code_id: string | null;
  promo_code: string | null;
  promo_discount_amount: number;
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

export type OrderQuote = {
  subtotal: number;
  mealDiscountTotal: number;
  discountedSubtotal: number;
  promoCode: string | null;
  promoDiscountAmount: number;
  totalPrice: number;
};

export type QuoteOrderPayload = {
  items: OrderItemPayload[];
  promoCode?: string | null;
  customerPhoneNumber?: string | null;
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
      subtotal: number;
      meal_discount_total: number;
      discounted_subtotal: number;
      promo_code: string | null;
      promo_discount_amount: number;
      total_price: number;
    };
  }>(`/restaurants/${restaurantId}/orders/quote`, {
    method: "POST",
    body: JSON.stringify({
      promo_code: data.promoCode || null,
      customer_phone_number: data.customerPhoneNumber || null,
      items: data.items.map((item) => ({
        meal_id: item.mealId,
        quantity: item.quantity,
        selected_options: item.selectedOptions || [],
      })),
    }),
  });

  return {
    subtotal: Number(response.data.subtotal),
    mealDiscountTotal: Number(response.data.meal_discount_total),
    discountedSubtotal: Number(response.data.discounted_subtotal),
    promoCode: response.data.promo_code,
    promoDiscountAmount: Number(response.data.promo_discount_amount),
    totalPrice: Number(response.data.total_price),
  };
}
