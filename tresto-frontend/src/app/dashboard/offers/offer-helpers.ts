import type Discount from "@/models/discount-model";
import type { DiscountType } from "@/models/discount-model";
import type PromoCode from "@/models/promo-code-model";

export type OfferStatus = "active" | "inactive" | "scheduled" | "expired";

export const STATUS_LABELS: Record<OfferStatus, { label: string; className: string }> = {
  active: { label: "فعّال", className: "bg-green-100 text-green-700" },
  inactive: { label: "متوقف", className: "bg-gray-100 text-gray-600" },
  scheduled: { label: "مجدول", className: "bg-amber-100 text-amber-700" },
  expired: { label: "منتهي", className: "bg-red-100 text-red-700" },
};

/**
 * Dates are shown in Iraq time so server and client render the same text.
 */
const dateFormatter = new Intl.DateTimeFormat("ar-IQ-u-nu-latn", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Baghdad",
});

export function formatDate(value: string | null): string {
  return value ? dateFormatter.format(new Date(value)) : "";
}

export function formatPrice(value: number): string {
  return `${value.toLocaleString("en-US")} IQD`;
}

export function describeDiscountValue(discount: {
  type: DiscountType;
  value: number;
  maxDiscountAmount: number | null;
}): string {
  if (discount.type === "percentage") {
    const cap = discount.maxDiscountAmount
      ? ` (بحد أقصى ${formatPrice(discount.maxDiscountAmount)})`
      : "";

    return `خصم ${discount.value}%${cap}`;
  }

  return `خصم ${formatPrice(discount.value)}`;
}

export function getDiscountStatus(discount: Discount): OfferStatus {
  if (!discount.isActive) {
    return "inactive";
  }

  const now = Date.now();

  if (discount.endsAt && new Date(discount.endsAt).getTime() < now) {
    return "expired";
  }

  if (discount.startsAt && new Date(discount.startsAt).getTime() > now) {
    return "scheduled";
  }

  return "active";
}

export function getPromoCodeStatus(promoCode: PromoCode): OfferStatus {
  if (!promoCode.isActive) {
    return "inactive";
  }

  if (promoCode.expiresAt && new Date(promoCode.expiresAt).getTime() < Date.now()) {
    return "expired";
  }

  return "active";
}

/**
 * Converts an ISO date into the value format of an <input type="datetime-local">.
 */
export function toDateTimeInputValue(value: string | null): string {
  if (!value) {
    return "";
  }

  const date = new Date(value);
  const offsetDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);

  return offsetDate.toISOString().slice(0, 16);
}

/**
 * Converts a datetime-local value (browser local time) into an ISO UTC string for the API.
 */
export function fromDateTimeInputValue(value: string): string | null {
  return value ? new Date(value).toISOString() : null;
}

export function toNullableNumber(value: string): number | null {
  return value.trim() === "" ? null : Number(value);
}
