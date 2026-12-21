<?php

use App\Models\Discount;
use App\Models\PromoCode;
use App\Services\DiscountCalculator;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;

// Helpers (createRestaurantSetup, createMeal, createDiscount, createPromoCode) are global
// functions defined in DiscountsAndPromoCodesTest.php.

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->setup = createRestaurantSetup();
});

it('rounds down to the previous 250 IQD when asked', function () {
    $tenPercent = new Discount(['type' => 'percentage', 'value' => 10]);

    expect($tenPercent->calculateDiscountAmount(1500, DiscountCalculator::ROUND_DOWN))->toBe(0)    // 150 → 0
        ->and($tenPercent->calculateDiscountAmount(7600, DiscountCalculator::ROUND_DOWN))->toBe(750) // 760 → 750
        ->and($tenPercent->calculateDiscountAmount(5000, DiscountCalculator::ROUND_DOWN))->toBe(500) // exactly 500 stays
        ->and((new PromoCode(['type' => 'percentage', 'value' => 5]))->calculateDiscountAmount(9000, DiscountCalculator::ROUND_DOWN))->toBe(250) // 450 → 250
        ->and((new Discount(['type' => 'percentage', 'value' => 10, 'max_discount_amount' => 600]))->calculateDiscountAmount(9000, DiscountCalculator::ROUND_DOWN))->toBe(500); // 900 capped to 600 → 500
});

it('rounds up by default for new restaurants', function () {
    expect($this->setup['restaurant']->refresh()->discount_rounding)->toBe('up');

    Sanctum::actingAs($this->setup['admin']);

    $this->getJson('/api/restaurant/discount-rounding')
        ->assertOk()
        ->assertJsonPath('discount_rounding', 'up');
});

it('lets the owner switch the rounding direction', function () {
    Sanctum::actingAs($this->setup['admin']);

    $this->patchJson('/api/restaurant/discount-rounding', ['discount_rounding' => 'down'])
        ->assertOk()
        ->assertJsonPath('discount_rounding', 'down');

    expect($this->setup['restaurant']->refresh()->discount_rounding)->toBe('down');
});

it('rejects an unknown rounding direction', function (mixed $value) {
    Sanctum::actingAs($this->setup['admin']);

    $this->patchJson('/api/restaurant/discount-rounding', ['discount_rounding' => $value])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('discount_rounding');
})->with([['sideways'], [''], [null]]);

it('requires a signed-in owner to change the rounding', function () {
    $this->patchJson('/api/restaurant/discount-rounding', ['discount_rounding' => 'down'])
        ->assertUnauthorized();
});

it('uses the restaurant rounding on the menu, in quotes and in promo codes', function () {
    $restaurant = $this->setup['restaurant'];
    $meal = createMeal($this->setup, 1500);
    createDiscount($this->setup, ['value' => 10])->meals()->attach($meal); // 150 off
    createPromoCode($this->setup, ['code' => 'FIVE', 'type' => 'percentage', 'value' => 5]);

    $quote = fn () => $this->postJson("/api/restaurants/{$restaurant->id}/orders/quote", [
        'items' => [['meal_id' => $meal->id, 'quantity' => 4]],
        'promo_code' => 'FIVE',
    ])->assertOk();

    // Up: 150 → 250 per meal, so 4 × 1,250 = 5,000; 5% promo = 250 → 250.
    $this->getJson("/api/restaurant/public-data?slug={$restaurant->slug}")
        ->assertJsonPath('meals.0.discounted_price', 1250);
    $quote()->assertJsonPath('data.meal_discount_total', 1000)
        ->assertJsonPath('data.promo_discount_amount', 250)
        ->assertJsonPath('data.total_price', 4750);

    $restaurant->forceFill(['discount_rounding' => 'down'])->save();

    // Down: 150 → 0 per meal, so 4 × 1,500 = 6,000; 5% promo = 300 → 250.
    $this->getJson("/api/restaurant/public-data?slug={$restaurant->slug}")
        ->assertJsonPath('meals.0.discounted_price', 1500);
    $quote()->assertJsonPath('data.meal_discount_total', 0)
        ->assertJsonPath('data.promo_discount_amount', 250)
        ->assertJsonPath('data.total_price', 5750);
});
