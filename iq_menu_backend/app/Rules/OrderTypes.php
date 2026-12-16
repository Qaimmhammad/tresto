<?php

namespace App\Rules;

use App\Enums\OrderType;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

/**
 * A non-empty list of distinct order types (pickup, delivery, dine_in).
 * Errors are reported on the field itself so the dashboard can show one message.
 */
class OrderTypes implements ValidationRule
{
    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (! is_array($value) || ! array_is_list($value) || $value === []) {
            $fail('Choose at least one order type.');

            return;
        }

        foreach ($value as $orderType) {
            if (! is_string($orderType) || OrderType::tryFrom($orderType) === null) {
                $fail('The order types are invalid.');

                return;
            }
        }

        if (count(array_unique($value)) !== count($value)) {
            $fail('The order types must not repeat.');
        }
    }
}
