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
