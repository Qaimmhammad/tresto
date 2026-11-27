import type { DiscountType } from "./discount-model";

type PromoCode = {
    id: string,
    code: string,
    type: DiscountType,
    value: number,
    maxDiscountAmount: number | null,
    minOrderAmount: number | null,
    usageLimit: number | null,
    usageLimitPerCustomer: number | null,
    usedCount: number,
    expiresAt: string | null,
    isActive: boolean
}

export default PromoCode;
