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

    /**
     * The discount for the given amount. Never negative and never larger than the amount.
     */
    public static function calculate(string $type, int $value, ?int $maxDiscountAmount, int $amount): int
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
