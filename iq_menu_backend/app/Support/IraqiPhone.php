<?php

namespace App\Support;

/**
 * Iraqi mobile numbers, stored in the local 07XXXXXXXXX format.
 * Mirrors tresto-frontend/src/helpers/phone-number.ts.
 */
final class IraqiPhone
{
    public const PATTERN = '/^07[3-9]\d{8}$/';

    /**
     * "+964 770 123 4567", "00964-770-123-4567" and "0770 123 4567" all become "07701234567".
     * Anything that is not a string is returned unchanged for the validator to reject.
     */
    public static function normalize(mixed $phone): mixed
    {
        if (! is_string($phone)) {
            return $phone;
        }

        $normalized = preg_replace('/[\s\-().]/', '', $phone);

        return preg_replace('/^(?:\+|00)?964(?=7)/', '0', $normalized);
    }
}
