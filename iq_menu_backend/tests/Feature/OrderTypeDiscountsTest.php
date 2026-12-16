<?php

use App\Models\Discount;
use App\Models\Order;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;

// Helpers (createRestaurantSetup, createMeal, createDiscount, createPromoCode, placeOrder)
// are global functions defined in DiscountsAndPromoCodesTest.php.

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->setup = createRestaurantSetup();
});

it('defaults discounts and promo codes to all order types', function () {
    Sanctum::actingAs($this->setup['admin']);

    $this->postJson('/api/discounts', ['name' => 'Deal', 'type' => 'fixed', 'value' => 100])
        ->assertCreated()->assertJsonPath('data.order_types', ['pickup', 'delivery', 'dine_in']);

    $this->postJson('/api/promo-codes', ['code' => 'ALL', 'type' => 'fixed', 'value' => 100])
        ->assertCreated()->assertJsonPath('data.order_types', ['pickup', 'delivery', 'dine_in']);

    expect(createDiscount($this->setup)->refresh()->order_types)->toBe(Discount::ALL_ORDER_TYPES)
        ->and(createPromoCode($this->setup)->refresh()->order_types)->toBe(Discount::ALL_ORDER_TYPES);
});

it('stores a chosen subset of order types in a stable order and keeps it on partial updates', function () {
    Sanctum::actingAs($this->setup['admin']);

    $id = $this->postJson('/api/discounts', [
        'name' => 'Deal', 'type' => 'fixed', 'value' => 100, 'order_types' => ['dine_in', 'delivery'],
    ])->assertCreated()->assertJsonPath('data.order_types', ['delivery', 'dine_in'])->json('data.id');

    $this->patchJson("/api/discounts/{$id}", ['value' => 200])
        ->assertOk()->assertJsonPath('data.order_types', ['delivery', 'dine_in']);

    $promoId = $this->postJson('/api/promo-codes', [
        'code' => 'DEL', 'type' => 'fixed', 'value' => 100, 'order_types' => ['delivery'],
    ])->assertCreated()->assertJsonPath('data.order_types', ['delivery'])->json('data.id');

    $this->patchJson("/api/promo-codes/{$promoId}", ['value' => 300])
        ->assertOk()->assertJsonPath('data.order_types', ['delivery']);
});

it('rejects empty, unknown, duplicate or non-array order types', function (mixed $orderTypes) {
    Sanctum::actingAs($this->setup['admin']);

    $this->postJson('/api/discounts', ['name' => 'Deal', 'type' => 'fixed', 'value' => 100, 'order_types' => $orderTypes])
        ->assertUnprocessable()->assertJsonValidationErrors('order_types');

    $this->postJson('/api/promo-codes', ['code' => 'X1', 'type' => 'fixed', 'value' => 100, 'order_types' => $orderTypes])
        ->assertUnprocessable()->assertJsonValidationErrors('order_types');
})->with([
    'empty' => [[]],
    'unknown' => [['takeaway']],
    'duplicate' => [['delivery', 'delivery']],
    'string' => ['delivery'],
]);

it('allows discounts for different order types on the same meal and period', function () {
    $meal = createMeal($this->setup, 1000);
    createDiscount($this->setup, ['order_types' => ['delivery']])->meals()->attach($meal);
    Sanctum::actingAs($this->setup['admin']);

    $this->postJson('/api/discounts', ['name' => 'Dine', 'type' => 'fixed', 'value' => 100,
        'order_types' => ['dine_in'], 'meal_ids' => [$meal->id]])->assertCreated();

    $this->postJson('/api/discounts', ['name' => 'All', 'type' => 'fixed', 'value' => 100,
        'meal_ids' => [$meal->id]])->assertUnprocessable()->assertJsonValidationErrors('meal_ids');

    $this->postJson('/api/discounts', ['name' => 'Del+Pick', 'type' => 'fixed', 'value' => 100,
        'order_types' => ['pickup', 'delivery'], 'meal_ids' => [$meal->id]])
        ->assertUnprocessable()->assertJsonValidationErrors('meal_ids');

    $this->postJson('/api/discounts', ['name' => 'Pickup', 'type' => 'fixed', 'value' => 100,
        'order_types' => ['pickup'], 'meal_ids' => [$meal->id]])->assertCreated();
});

it('rejects widening a discount\'s order types into another discount on the same meal', function () {
    $meal = createMeal($this->setup, 1000);
    createDiscount($this->setup, ['order_types' => ['delivery']])->meals()->attach($meal);
    $pickup = createDiscount($this->setup, ['order_types' => ['pickup']]);
    $pickup->meals()->attach($meal);
    Sanctum::actingAs($this->setup['admin']);

    $this->patchJson("/api/discounts/{$pickup->id}", ['order_types' => ['pickup', 'delivery']])
        ->assertUnprocessable()->assertJsonValidationErrors('meal_ids');
});

it('replaces only the meal discounts whose order types intersect', function () {
    $meal = createMeal($this->setup, 1000);
    $delivery = createDiscount($this->setup, ['order_types' => ['delivery']]);
    $dineIn = createDiscount($this->setup, ['order_types' => ['dine_in']]);
    $delivery->meals()->attach($meal);
    $dineIn->meals()->attach($meal);
    $newDelivery = createDiscount($this->setup, ['order_types' => ['delivery', 'pickup']]);
    Sanctum::actingAs($this->setup['admin']);

    $this->putJson(route('meals.discount.replace', $meal), ['discount_id' => $newDelivery->id])->assertOk();

    expect($meal->discounts()->pluck('discounts.id')->sort()->values()->all())
        ->toEqual(collect([$dineIn->id, $newDelivery->id])->sort()->values()->all())
        ->and(Discount::find($delivery->id))->not->toBeNull();
});
