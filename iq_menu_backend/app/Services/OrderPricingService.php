<?php

namespace App\Services;

use App\Models\Meal;
use App\Models\Order;
use App\Models\PromoCode;
use App\Models\Restaurant;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Collection;
use Illuminate\Validation\ValidationException;

/**
 * Calculates order prices on the server. Automatic meal discounts are applied
 * first, then an optional promo code is applied to the discounted subtotal. A delivery fee
 * (resolved by DeliveryCoverageService, never taken from the request) is added last, so promo
 * codes and their minimum order amount only ever apply to the food.
 */
class OrderPricingService
{
    /**
     * @param  array<int, array{meal_id: string, quantity: int, selected_options?: array<int, array{name: string}>|null}>  $items
     * @param  string|null  $orderType  pickup, delivery or dine_in. Without it only discounts and promo codes that cover every order type apply.
     * @return array{
     *     items: array<int, array{meal: Meal, quantity: int, selected_options: array, original_unit_price: int, discount_id: ?string, discount_amount: int, unit_price: int, total_price: int}>,
     *     subtotal: int,
     *     meal_discount_total: int,
     *     discounted_subtotal: int,
     *     promo_code: ?PromoCode,
     *     promo_discount_amount: int,
     *     delivery_fee: int,
     *     total_price: int
     * }
     */
    public function calculate(
        Restaurant $restaurant,
        array $items,
        ?string $promoCode = null,
        ?string $customerPhoneNumber = null,
        bool $lockPromoCode = false,
        int $deliveryFee = 0,
        ?string $orderType = null
    ): array {
        $meals = $this->loadMeals($restaurant, $items);

        $lines = [];
        $subtotal = 0;
        $mealDiscountTotal = 0;

        foreach ($items as $item) {
            $meal = $meals[$item['meal_id']];
            $quantity = (int) $item['quantity'];
            $selectedOptions = $item['selected_options'] ?? [];

            $originalUnitPrice = $meal->price + $this->calculateOptionsPrice($meal, $selectedOptions);

            $discount = $meal->currentDiscount($orderType);
            $unitDiscountAmount = $discount?->calculateDiscountAmount($meal->price, $restaurant->discountRounding()) ?? 0;
            $unitPrice = $originalUnitPrice - $unitDiscountAmount;

            $subtotal += $originalUnitPrice * $quantity;
            $mealDiscountTotal += $unitDiscountAmount * $quantity;

            $lines[] = [
                'meal' => $meal,
                'quantity' => $quantity,
                'selected_options' => $selectedOptions,
                'original_unit_price' => $originalUnitPrice,
                'discount_id' => $unitDiscountAmount > 0 ? $discount->id : null,
                'discount_amount' => $unitDiscountAmount * $quantity,
                'unit_price' => $unitPrice,
                'total_price' => $unitPrice * $quantity,
            ];
        }

        $discountedSubtotal = $subtotal - $mealDiscountTotal;

        $resolvedPromoCode = null;
        $promoDiscountAmount = 0;

        if ($promoCode !== null && trim($promoCode) !== '') {
            $resolvedPromoCode = $this->resolvePromoCode(
                $restaurant,
                $promoCode,
                $discountedSubtotal,
                $customerPhoneNumber,
                $lockPromoCode,
                $orderType
            );

            $promoDiscountAmount = $resolvedPromoCode->calculateDiscountAmount($discountedSubtotal, $restaurant->discountRounding());
        }

        return [
            'items' => $lines,
            'subtotal' => $subtotal,
            'meal_discount_total' => $mealDiscountTotal,
            'discounted_subtotal' => $discountedSubtotal,
            'promo_code' => $resolvedPromoCode,
            'promo_discount_amount' => $promoDiscountAmount,
            'delivery_fee' => $deliveryFee,
            'total_price' => $discountedSubtotal - $promoDiscountAmount + $deliveryFee,
        ];
    }

    /**
     * @param  array<int, array{meal_id: string}>  $items
     * @return Collection<string, Meal>
     */
    private function loadMeals(Restaurant $restaurant, array $items): Collection
    {
        $mealIds = collect($items)->pluck('meal_id')->unique();

        $meals = Meal::whereIn('id', $mealIds)
            ->where('restaurant_id', $restaurant->id)
            ->where('is_available', true)
            ->with(['discounts' => fn ($query) => $query
                ->where('discounts.restaurant_id', $restaurant->id)
                ->currentlyActive()])
            ->get()
            ->keyBy('id');

        if ($meals->count() !== $mealIds->count()) {
            throw ValidationException::withMessages([
                'items' => 'One or more meals are unavailable or do not belong to this restaurant.',
            ]);
        }

        return $meals;
    }

    /**
     * Option prices always come from the meal definition, never from the request.
     *
     * @param  array<int, array{name: string}>  $selectedOptions
     */
    private function calculateOptionsPrice(Meal $meal, array $selectedOptions): int
    {
        $optionsPrice = 0;

        foreach ($selectedOptions as $selectedOption) {
            $optionName = $selectedOption['name'];

            $option = collect($meal->options)->firstWhere('name', $optionName);

            if (! $option) {
                throw ValidationException::withMessages([
                    'items' => "Invalid option '{$optionName}' for meal '{$meal->name}'.",
                ]);
            }

            $optionsPrice += (int) round((float) $option['price']);
        }

        return $optionsPrice;
    }

    private function resolvePromoCode(
        Restaurant $restaurant,
        string $code,
        int $discountedSubtotal,
        ?string $customerPhoneNumber,
        bool $lockPromoCode,
        ?string $orderType
    ): PromoCode {
        $query = PromoCode::where('restaurant_id', $restaurant->id)
            ->where('code', PromoCode::normalizeCode($code));

        if ($lockPromoCode) {
            $query->lockForUpdate();
        }

        $promoCode = $query->first();

        if (
            ! $promoCode ||
            ! $promoCode->is_active ||
            $promoCode->isExpired()
        ) {
            throw ValidationException::withMessages([
                'promo_code' => 'The promo code is invalid or has expired.',
            ]);
        }

        if (! $promoCode->appliesToOrderType($orderType)) {
            throw ValidationException::withMessages([
                'promo_code' => 'This promo code is not available for this order type.',
            ]);
        }

        if (
            $promoCode->min_order_amount !== null &&
            $discountedSubtotal < $promoCode->min_order_amount
        ) {
            throw ValidationException::withMessages([
                'promo_code' => "The order subtotal must be at least {$promoCode->min_order_amount} to use this promo code.",
            ]);
        }

        if (
            $promoCode->usage_limit !== null &&
            $this->consumingOrdersQuery($promoCode)->count() >= $promoCode->usage_limit
        ) {
            throw ValidationException::withMessages([
                'promo_code' => 'This promo code has reached its usage limit.',
            ]);
        }

        if ($promoCode->usage_limit_per_customer !== null) {
            $phoneNumber = $customerPhoneNumber !== null ? trim($customerPhoneNumber) : '';

            if ($phoneNumber === '') {
                throw ValidationException::withMessages([
                    'customer_phone_number' => 'A phone number is required to use this promo code.',
                ]);
            }

            $customerUsage = $this->consumingOrdersQuery($promoCode)
                ->where('customer_phone_number', $phoneNumber)
                ->count();

            if ($customerUsage >= $promoCode->usage_limit_per_customer) {
                throw ValidationException::withMessages([
                    'promo_code' => 'You have already used this promo code the maximum number of times.',
                ]);
            }
        }

        return $promoCode;
    }

    /**
     * Orders that count towards a promo code's usage (rejected/cancelled orders release their usage).
     *
     * @return HasMany<Order, PromoCode>
     */
    private function consumingOrdersQuery(PromoCode $promoCode)
    {
        return $promoCode->orders()
            ->whereNotIn('status', PromoCode::NON_CONSUMING_ORDER_STATUSES);
    }
}
