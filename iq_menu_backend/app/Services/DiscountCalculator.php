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

    /** The customer gets the extra: 150 → 250, 760 → 1,000. */
    public const ROUND_UP = 'up';

    /** The restaurant keeps the extra: 150 → 0, 760 → 750. */
    public const ROUND_DOWN = 'down';

    public const ROUNDINGS = [self::ROUND_UP, self::ROUND_DOWN];

    /**
     * The discount for the given amount, rounded to a whole 250 IQD in the restaurant's chosen
     * direction, so prices stay payable in real money. Rounding up can take a capped percentage
     * up to 249 IQD over its cap. Never negative and never larger than the amount.
     */
    public static function calculate(
        string $type,
        int $value,
        ?int $maxDiscountAmount,
        int $amount,
        string $rounding = self::ROUND_UP
    ): int {
        $discountAmount = self::rawDiscount($type, $value, $maxDiscountAmount, $amount);
        $steps = $rounding === self::ROUND_DOWN
            ? intdiv($discountAmount, self::ROUNDING_STEP)
            : intdiv($discountAmount + self::ROUNDING_STEP - 1, self::ROUNDING_STEP);

        return max(0, min($steps * self::ROUNDING_STEP, $amount));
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
