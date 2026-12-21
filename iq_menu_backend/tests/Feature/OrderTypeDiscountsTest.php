<?php

use App\Models\Discount;
use App\Models\Order;
use App\Models\Table;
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

it('applies a meal discount only to its order types', function () {
    $meal = createMeal($this->setup, 10000);
    createDiscount($this->setup, ['value' => 20, 'order_types' => ['delivery']])->meals()->attach($meal);

    $response = placeOrder($this->setup, [['meal_id' => $meal->id, 'quantity' => 1]])->assertCreated(); // pickup

    expect($response->json('data.total_price'))->toBe(10000);
});

it('uses the discount matching the order type when a meal has several', function () {
    $meal = createMeal($this->setup, 10000);
    createDiscount($this->setup, ['value' => 10, 'order_types' => ['pickup']])->meals()->attach($meal);
    createDiscount($this->setup, ['value' => 30, 'order_types' => ['delivery']])->meals()->attach($meal);

    $response = placeOrder($this->setup, [['meal_id' => $meal->id, 'quantity' => 1]])->assertCreated();

    expect($response->json('data.total_price'))->toBe(9000);
});

it('rejects a promo code for an order type it does not cover', function () {
    $meal = createMeal($this->setup, 10000);
    createPromoCode($this->setup, ['code' => 'DEL', 'order_types' => ['delivery']]);

    placeOrder($this->setup, [['meal_id' => $meal->id, 'quantity' => 1]], ['promo_code' => 'DEL'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors(['promo_code' => 'This promo code is not available for this order type.']);

    expect(Order::count())->toBe(0);
});

it('accepts a promo code for an order type it covers', function () {
    $meal = createMeal($this->setup, 10000);
    createPromoCode($this->setup, ['code' => 'PICK', 'order_types' => ['pickup', 'dine_in']]);

    $response = placeOrder($this->setup, [['meal_id' => $meal->id, 'quantity' => 1]], ['promo_code' => 'PICK'])
        ->assertCreated();

    expect($response->json('data.total_price'))->toBe(9000);
});

it('quotes by order type and treats a missing order type as all-types only', function () {
    $meal = createMeal($this->setup, 10000);
    createDiscount($this->setup, ['value' => 20, 'order_types' => ['pickup']])->meals()->attach($meal);
    $url = "/api/restaurants/{$this->setup['restaurant']->id}/orders/quote";
    $items = [['meal_id' => $meal->id, 'quantity' => 1]];

    $this->postJson($url, ['items' => $items, 'order_type' => 'pickup'])->assertOk()->assertJsonPath('data.total_price', 8000);
    $this->postJson($url, ['items' => $items, 'order_type' => 'delivery'])->assertOk()->assertJsonPath('data.total_price', 10000);
    $this->postJson($url, ['items' => $items])->assertOk()->assertJsonPath('data.total_price', 10000);
    $this->postJson($url, ['items' => $items, 'order_type' => 'takeaway'])->assertUnprocessable()->assertJsonValidationErrors('order_type');
});

it('rejects a type-limited promo code in a quote without an order type', function () {
    $meal = createMeal($this->setup, 10000);
    createPromoCode($this->setup, ['code' => 'DEL', 'order_types' => ['delivery']]);
    $url = "/api/restaurants/{$this->setup['restaurant']->id}/orders/quote";
    $items = [['meal_id' => $meal->id, 'quantity' => 1]];

    $this->postJson($url, ['items' => $items, 'promo_code' => 'DEL'])->assertUnprocessable()->assertJsonValidationErrors('promo_code');
    $this->postJson($url, ['items' => $items, 'promo_code' => 'DEL', 'order_type' => 'delivery'])
        ->assertOk()->assertJsonPath('data.promo_discount_amount', 1000);
});

it('applies dine-in discounts to table orders', function () {
    $meal = createMeal($this->setup, 10000);
    createDiscount($this->setup, ['value' => 20, 'order_types' => ['dine_in']])->meals()->attach($meal);
    $table = Table::create(['branch_id' => $this->setup['branch']->id, 'table_number' => '3', 'qr_code' => 'https://eatro.org/t/y']);

    $response = $this->postJson("/api/t/{$table->id}/orders", [
        'customer_name' => 'Ali',
        'items' => [['meal_id' => $meal->id, 'quantity' => 1]],
    ])->assertCreated();

    expect($response->json('data.total_price'))->toBe(8000);
});

it('shows type-limited discounts on the menu without lowering the price', function () {
    $meal = createMeal($this->setup, 10000);
    createDiscount($this->setup, ['value' => 25, 'order_types' => ['delivery']])->meals()->attach($meal);

    $this->getJson("/api/restaurant/public-data?slug={$this->setup['restaurant']->slug}")
        ->assertOk()
        ->assertJsonPath('meals.0.discounted_price', 10000)
        ->assertJsonPath('meals.0.active_discount.value', 25)
        ->assertJsonPath('meals.0.active_discount.order_types', ['delivery']);
});

it('lists every type-limited discount of a meal on the menu, oldest first', function () {
    $meal = createMeal($this->setup, 10000);
    createDiscount($this->setup, ['type' => 'fixed', 'value' => 1000, 'order_types' => ['delivery']])->meals()->attach($meal);
    $this->travel(1)->minutes();
    createDiscount($this->setup, ['value' => 5, 'order_types' => ['dine_in']])->meals()->attach($meal);

    $this->getJson("/api/restaurant/public-data?slug={$this->setup['restaurant']->slug}")
        ->assertOk()
        ->assertJsonPath('meals.0.discounted_price', 10000)
        ->assertJsonCount(2, 'meals.0.order_type_discounts')
        ->assertJsonPath('meals.0.order_type_discounts.0.value', 1000)
        ->assertJsonPath('meals.0.order_type_discounts.0.order_types', ['delivery'])
        ->assertJsonPath('meals.0.order_type_discounts.1.value', 5)
        ->assertJsonPath('meals.0.order_type_discounts.1.order_types', ['dine_in']);
});

it('keeps the all-types discount out of the type-limited list', function () {
    $meal = createMeal($this->setup, 10000);
    createDiscount($this->setup, ['value' => 20])->meals()->attach($meal);
    createDiscount($this->setup, ['value' => 10, 'order_types' => ['pickup']])->meals()->attach($meal);

    $this->getJson("/api/restaurant/public-data?slug={$this->setup['restaurant']->slug}")
        ->assertOk()
        ->assertJsonPath('meals.0.discounted_price', 8000)
        ->assertJsonPath('meals.0.active_discount.value', 20)
        ->assertJsonCount(1, 'meals.0.order_type_discounts')
        ->assertJsonPath('meals.0.order_type_discounts.0.order_types', ['pickup']);
});

it('lowers the menu price for an all-types discount and exposes its order types', function () {
    $meal = createMeal($this->setup, 10000);
    createDiscount($this->setup, ['value' => 25])->meals()->attach($meal);

    $this->getJson("/api/restaurant/public-data?slug={$this->setup['restaurant']->slug}")
        ->assertOk()
        ->assertJsonPath('meals.0.discounted_price', 7500)
        ->assertJsonPath('meals.0.active_discount.order_types', ['pickup', 'delivery', 'dine_in']);
});

it('hides inactive or expired type-limited discounts from the menu', function () {
    $meal = createMeal($this->setup, 10000);
    createDiscount($this->setup, ['order_types' => ['delivery'], 'is_active' => false])->meals()->attach($meal);
    createDiscount($this->setup, ['order_types' => ['pickup'], 'starts_at' => now()->subDays(3), 'ends_at' => now()->subDay()])->meals()->attach($meal);

    $this->getJson("/api/restaurant/public-data?slug={$this->setup['restaurant']->slug}")
        ->assertOk()
        ->assertJsonPath('meals.0.discounted_price', 10000)
        ->assertJsonPath('meals.0.active_discount', null)
        ->assertJsonPath('meals.0.order_type_discounts', []);
});
