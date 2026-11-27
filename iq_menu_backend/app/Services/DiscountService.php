<?php

namespace App\Services;

use App\Models\Discount;
use App\Models\Meal;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class DiscountService
{
    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data, string $restaurantId): Discount
    {
        return DB::transaction(function () use ($data, $restaurantId) {
            $discount = new Discount(collect($data)->except('meal_ids')->all());
            $discount->restaurant_id = $restaurantId;

            $mealIds = $data['meal_ids'] ?? [];

            $this->assertNoOverlappingDiscounts($discount, $mealIds);

            $discount->save();
            $discount->meals()->sync($mealIds);

            return $discount->load('meals:id,name,price');
        });
    }

    /**
     * Updates the discount. When meal_ids is present the attached meals are synced.
     *
     * @param  array<string, mixed>  $data
     */
    public function update(Discount $discount, array $data): Discount
    {
        return DB::transaction(function () use ($discount, $data) {
            $discount->fill(collect($data)->except('meal_ids')->all());

            $mealIds = array_key_exists('meal_ids', $data)
                ? ($data['meal_ids'] ?? [])
                : $discount->meals()->pluck('meals.id')->all();

            $this->assertNoOverlappingDiscounts($discount, $mealIds);

            $discount->save();

            if (array_key_exists('meal_ids', $data)) {
                $discount->meals()->sync($mealIds);
            }

            return $discount->load('meals:id,name,price');
        });
    }

    /**
     * Assigns the discount to the meal, detaching (never deleting) any discount it would overlap with.
     */
    public function replaceMealDiscount(Meal $meal, Discount $discount): Meal
    {
        return DB::transaction(function () use ($meal, $discount) {
            if ($discount->is_active) {
                $conflictingIds = $meal->discounts()
                    ->where('discounts.id', '!=', $discount->id)
                    ->overlapping($discount->starts_at, $discount->ends_at)
                    ->pluck('discounts.id');

                $meal->discounts()->detach($conflictingIds);
            }

            $meal->discounts()->syncWithoutDetaching([$discount->id]);

            return $meal->load('discounts');
        });
    }

    /**
     * Ensures none of the meals already has another active discount overlapping this one's date window.
     *
     * @param  array<int, string>  $mealIds
     */
    private function assertNoOverlappingDiscounts(Discount $discount, array $mealIds): void
    {
        if (! $discount->is_active || $mealIds === []) {
            return;
        }

        $conflictingMeals = Meal::whereIn('id', $mealIds)
            ->whereHas('discounts', fn ($query) => $query
                ->when($discount->exists, fn ($q) => $q->where('discounts.id', '!=', $discount->id))
                ->overlapping($discount->starts_at, $discount->ends_at))
            ->pluck('name');

        if ($conflictingMeals->isNotEmpty()) {
            throw ValidationException::withMessages([
                'meal_ids' => 'These meals already have an active discount in the same period: '.$conflictingMeals->implode(', ').'.',
            ]);
        }
    }
}
