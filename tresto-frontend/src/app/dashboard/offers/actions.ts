"use server";

import serverFetch, { ApiError } from "@/api/server-client";
import { apiErrorMessage } from "@/helpers/api-error-message";
import {
  createDiscount,
  deleteDiscount,
  DiscountPayload,
  getDiscounts,
  updateDiscount,
} from "@/api/discounts/discounts";
import {
  createPromoCode,
  deletePromoCode,
  getPromoCodes,
  PromoCodePayload,
  updatePromoCode,
} from "@/api/promo-codes/promo-codes";
import { getRestaurantMeals } from "@/api/meals/meals";
import type Discount from "@/models/discount-model";
import type PromoCode from "@/models/promo-code-model";
import type { DiscountMeal } from "@/models/discount-model";

export type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; message: string; errors?: Record<string, string> };

/**
 * Arabic messages for backend validation errors, keyed by field name.
 */
const FIELD_ERRORS: Record<string, string> = {
  name: "اسم الخصم مطلوب ويجب أن يكون بين 2 و 100 حرف.",
  type: "يرجى اختيار نوع الخصم.",
  value: "قيمة الخصم غير صالحة.",
  max_discount_amount: "الحد الأقصى للخصم غير صالح.",
  starts_at: "تاريخ البداية غير صالح.",
  ends_at: "يجب أن يكون تاريخ الانتهاء بعد تاريخ البداية.",
  meal_ids: "إحدى الوجبات المختارة غير صالحة.",
  code: "الكود غير صالح.",
  min_order_amount: "الحد الأدنى للطلب غير صالح.",
  usage_limit: "حد الاستخدام الكلي غير صالح.",
  usage_limit_per_customer: "حد الاستخدام لكل زبون غير صالح.",
  expires_at: "تاريخ الانتهاء غير صالح.",
  is_active: "حالة التفعيل غير صالحة.",
  order_types: "أنواع الطلب غير صالحة.",
};

function translateFieldError(field: string, message: string): string {
  const baseField = field.split(".")[0];

  if (baseField === "meal_ids" && message.includes("already have an active discount")) {
    const mealNames = message.split(":").slice(1).join(":").replace(/\.$/, "").trim();
    return `هذه الوجبات لديها خصم فعّال آخر في نفس الفترة لنفس نوع الطلب: ${mealNames}`;
  }

  if (baseField === "order_types" && message.includes("at least one")) {
    return "اختر نوع طلب واحد على الأقل.";
  }

  if (baseField === "value" && message.includes("cannot exceed 100")) {
    return "لا يمكن أن تتجاوز نسبة الخصم 100%.";
  }

  if (baseField === "max_discount_amount" && message.includes("only allowed for percentage")) {
    return "الحد الأقصى للخصم متاح فقط للخصم بالنسبة المئوية.";
  }

  if (baseField === "code" && message.includes("already been taken")) {
    return "هذا الكود مستخدم مسبقاً.";
  }

  if (baseField === "code" && message.includes("may only contain")) {
    return "يجب أن يحتوي الكود على أحرف إنجليزية وأرقام و - و _ فقط.";
  }

  if (baseField === "code" && message.includes("at least")) {
    return "يجب أن يتكون الكود من 3 أحرف على الأقل.";
  }

  return FIELD_ERRORS[baseField] ?? "قيمة غير صالحة.";
}

function toFailure(error: unknown, fallbackMessage: string): { success: false; message: string; errors?: Record<string, string> } {
  if (error instanceof ApiError) {
    const data = error.data as { errors?: Record<string, string[]> } | null;

    if (error.status === 422 && data?.errors) {
      const errors: Record<string, string> = {};

      for (const [field, messages] of Object.entries(data.errors)) {
        const baseField = field.split(".")[0];
        errors[baseField] ??= translateFieldError(field, messages[0] ?? "");
      }

      return { success: false, message: "يرجى تصحيح الأخطاء في النموذج.", errors };
    }

  }

  // Plan limits, expired session, missing permission, server down...
  return { success: false, message: apiErrorMessage(error, { fallback: fallbackMessage }) };
}

export async function getDiscountsAction(): Promise<ActionResult<Discount[]>> {
  try {
    return { success: true, data: await getDiscounts() };
  } catch (error) {
    return toFailure(error, "تعذر تحميل الخصومات.");
  }
}

export async function getPromoCodesAction(): Promise<ActionResult<PromoCode[]>> {
  try {
    return { success: true, data: await getPromoCodes() };
  } catch (error) {
    return toFailure(error, "تعذر تحميل أكواد الخصم.");
  }
}

export async function getOfferMealsAction(): Promise<ActionResult<DiscountMeal[]>> {
  try {
    const response = await getRestaurantMeals();

    return {
      success: true,
      data: response.data.map((meal: { id: string; name: string; price: number }) => ({
        id: meal.id,
        name: meal.name,
        price: Number(meal.price),
      })),
    };
  } catch (error) {
    return toFailure(error, "تعذر تحميل الوجبات.");
  }
}

export async function saveDiscountAction(
  discountId: string | null,
  data: DiscountPayload
): Promise<ActionResult<Discount>> {
  try {
    const discount = discountId
      ? await updateDiscount(discountId, data)
      : await createDiscount(data);

    return { success: true, data: discount };
  } catch (error) {
    return toFailure(error, "تعذر حفظ الخصم. حاول مرة أخرى.");
  }
}

export async function deleteDiscountAction(discountId: string): Promise<ActionResult<null>> {
  try {
    await deleteDiscount(discountId);

    return { success: true, data: null };
  } catch (error) {
    return toFailure(error, "تعذر حذف الخصم.");
  }
}

export async function savePromoCodeAction(
  promoCodeId: string | null,
  data: PromoCodePayload
): Promise<ActionResult<PromoCode>> {
  try {
    const promoCode = promoCodeId
      ? await updatePromoCode(promoCodeId, data)
      : await createPromoCode(data);

    return { success: true, data: promoCode };
  } catch (error) {
    return toFailure(error, "تعذر حفظ كود الخصم. حاول مرة أخرى.");
  }
}

export async function deletePromoCodeAction(promoCodeId: string): Promise<ActionResult<null>> {
  try {
    await deletePromoCode(promoCodeId);

    return { success: true, data: null };
  } catch (error) {
    return toFailure(error, "تعذر حذف كود الخصم.");
  }
}

/** "up": the customer gets the extra (150 → 250). "down": the restaurant keeps it (150 → 0). */
export type DiscountRounding = "up" | "down";

export async function getDiscountRoundingAction(): Promise<ActionResult<DiscountRounding>> {
  try {
    const response = await serverFetch<{ discount_rounding: DiscountRounding }>("/restaurant/discount-rounding");
    return { success: true, data: response.discount_rounding };
  } catch (error) {
    return toFailure(error, "تعذر تحميل إعداد تقريب الخصومات.");
  }
}

export async function setDiscountRoundingAction(rounding: DiscountRounding): Promise<ActionResult<DiscountRounding>> {
  try {
    const response = await serverFetch<{ discount_rounding: DiscountRounding }>("/restaurant/discount-rounding", {
      method: "PATCH",
      body: JSON.stringify({ discount_rounding: rounding }),
    });
    return { success: true, data: response.discount_rounding };
  } catch (error) {
    return toFailure(error, "تعذر حفظ إعداد تقريب الخصومات.");
  }
}
