<?php

namespace App\Models\Concerns;

use App\Enums\OrderType;
use Illuminate\Database\Eloquent\Casts\Attribute;

/**
 * Restricts a discount or promo code to some order types (`order_types` JSON column).
 * Models using this trait must cast `order_types` to `array` and default it to all types.
 */
trait HasOrderTypes
{
    /** Every order type, in display/storage order. */
    public const ALL_ORDER_TYPES = [
        OrderType::Pickup->value,
        OrderType::Delivery->value,
        OrderType::DineIn->value,
    ];

    /** JSON default for the `order_types` attribute. */
    public const ALL_ORDER_TYPES_JSON = '["pickup","delivery","dine_in"]';

    /**
     * Stores the types de-duplicated and in ALL_ORDER_TYPES order, so equality checks are stable.
     */
    protected function orderTypes(): Attribute
    {
        return Attribute::make(
            set: fn ($value) => json_encode(self::normalizeOrderTypes(
                is_string($value) ? (json_decode($value, true) ?? []) : (array) $value
            )),
        );
    }

    /**
     * @param  array<int, string>  $orderTypes
     * @return array<int, string>
     */
    public static function normalizeOrderTypes(array $orderTypes): array
    {
        return array_values(array_intersect(self::ALL_ORDER_TYPES, $orderTypes));
    }

    public function coversAllOrderTypes(): bool
    {
        return array_diff(self::ALL_ORDER_TYPES, $this->order_types ?? []) === [];
    }

    /**
     * Whether this applies to the given order type. Without an order type (e.g. a quote from an
     * older client) only discounts that cover every order type apply.
     */
    public function appliesToOrderType(?string $orderType): bool
    {
        if ($orderType === null) {
            return $this->coversAllOrderTypes();
        }

        return in_array($orderType, $this->order_types ?? [], true);
    }

    /**
     * Whether this and the given order types share at least one type.
     *
     * @param  array<int, string>  $orderTypes
     */
    public function sharesOrderTypeWith(array $orderTypes): bool
    {
        return array_intersect($this->order_types ?? [], $orderTypes) !== [];
    }
}
