<?php

namespace App\Services;

/**
 * Shared discount math used by both automatic meal discounts and promo codes.
 */
class DiscountCalculator
{
    public const TYPE_PERCENTAGE = 'percentage';

    public const TYPE_FIXED = 'fixed';

    public const TYPES = [self::TYPE_PERCENTAGE, self::TYPE_FIXED];

    /** The smallest IQD coin in circulation; every discount is a whole number of these. */
    public const ROUNDING_STEP = 250;

    /**
     * The discount for the given amount, rounded up to the next 250 IQD (150 → 250, 760 → 1,000)
     * so prices stay payable in real money. Rounding up favors the customer, so a capped
     * percentage can end up to 249 IQD over its cap. Never negative and never larger than the amount.
     */
    public static function calculate(string $type, int $value, ?int $maxDiscountAmount, int $amount): int
    {
        $discountAmount = self::rawDiscount($type, $value, $maxDiscountAmount, $amount);
        $rounded = intdiv($discountAmount + self::ROUNDING_STEP - 1, self::ROUNDING_STEP) * self::ROUNDING_STEP;

        return max(0, min($rounded, $amount));
    }

    private static function rawDiscount(string $type, int $value, ?int $maxDiscountAmount, int $amount): int
    {
        if ($amount <= 0) {
            return 0;
        }

        if ($type === self::TYPE_PERCENTAGE) {
            $discountAmount = intdiv($amount * $value, 100);

            if ($maxDiscountAmount !== null) {
                $discountAmount = min($discountAmount, $maxDiscountAmount);
            }
        } else {
            $discountAmount = $value;
        }

        return max(0, min($discountAmount, $amount));
    }
}
