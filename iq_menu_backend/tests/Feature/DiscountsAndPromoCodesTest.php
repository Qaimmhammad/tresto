<?php

use App\Enums\SubscriptionType;
use App\Models\Branch;
use App\Models\Category;
use App\Models\Discount;
use App\Models\Meal;
use App\Models\Order;
use App\Models\PromoCode;
use App\Models\Restaurant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

/**
 * @return array{restaurant: Restaurant, branch: Branch, category: Category, admin: User}
 */
function createRestaurantSetup(): array
{
    $restaurant = Restaurant::create(['name' => 'Resto', 'slug' => Str::lower(Str::random(10))]);
    $restaurant->changeSubscriptionType(SubscriptionType::Pro);
    $branch = Branch::create(['name' => 'Main', 'address' => 'Street', 'restaurant_id' => $restaurant->id]);
    $category = Category::create(['name' => 'Food', 'restaurant_id' => $restaurant->id]);
    $admin = User::create([
        'name' => 'Admin',
        'user_name' => Str::random(10),
        'password' => 'password',
        'restaurant_id' => $restaurant->id,
        'role' => 'admin',
    ]);

    return compact('restaurant', 'branch', 'category', 'admin');
}

function createMeal(array $setup, int $price, array $options = []): Meal
{
    return Meal::create([
        'restaurant_id' => $setup['restaurant']->id,
        'category_id' => $setup['category']->id,
        'name' => 'Meal '.Str::random(5),
        'price' => $price,
        'options' => $options,
    ]);
}

function createDiscount(array $setup, array $attributes = []): Discount
{
    return Discount::create([
        'restaurant_id' => $setup['restaurant']->id,
        'name' => 'Discount',
        'type' => Discount::TYPE_PERCENTAGE,
        'value' => 10,
        ...$attributes,
    ]);
}

function createPromoCode(array $setup, array $attributes = []): PromoCode
{
    return PromoCode::create([
        'restaurant_id' => $setup['restaurant']->id,
        'code' => 'CODE'.Str::upper(Str::random(5)),
        'type' => 'percentage',
        'value' => 10,
        ...$attributes,
    ]);
}

function placeOrder(array $setup, array $items, array $extra = [])
{
    return test()->postJson("/api/branches/orders/{$setup['branch']->id}", [
        'order_type' => 'pickup',
        'customer_name' => 'Ali',
        'customer_phone_number' => '07801234567',
        'items' => $items,
        ...$extra,
    ]);
}

beforeEach(function () {
    $this->setup = createRestaurantSetup();
});

it('calculates percentage discounts with a maximum cap and fixed discounts capped at the amount', function () {
    $percentage = new Discount(['type' => 'percentage', 'value' => 50, 'max_discount_amount' => 3000]);
    $fixed = new Discount(['type' => 'fixed', 'value' => 5000]);

    expect($percentage->calculateDiscountAmount(4000))->toBe(2000)
        ->and($percentage->calculateDiscountAmount(10000))->toBe(3000)
        ->and($fixed->calculateDiscountAmount(3000))->toBe(3000)
        ->and($fixed->calculateDiscountAmount(8000))->toBe(5000);
});

it('rounds discounts up to the next 250 IQD, the smallest coin', function () {
    $tenPercent = new Discount(['type' => 'percentage', 'value' => 10]);

    expect($tenPercent->calculateDiscountAmount(1500))->toBe(250)   // 150 → 250
        ->and($tenPercent->calculateDiscountAmount(3000))->toBe(500) // 300 → 500
        ->and($tenPercent->calculateDiscountAmount(5000))->toBe(500) // exactly 500 stays
        ->and($tenPercent->calculateDiscountAmount(7600))->toBe(1000) // 760 → 1000
        ->and((new Discount(['type' => 'fixed', 'value' => 100]))->calculateDiscountAmount(3000))->toBe(250)
        ->and((new PromoCode(['type' => 'percentage', 'value' => 5]))->calculateDiscountAmount(9000))->toBe(500); // 450 → 500
});

it('rounds a capped percentage discount up as well, but never above the amount', function () {
    $capped = new Discount(['type' => 'percentage', 'value' => 10, 'max_discount_amount' => 200]);
    $ninety = new Discount(['type' => 'percentage', 'value' => 90]);

    expect($capped->calculateDiscountAmount(3000))->toBe(250) // 300 capped to 200 → 250
        ->and($ninety->calculateDiscountAmount(1100))->toBe(1000) // 990 → 1000, still under the amount
        ->and((new Discount(['type' => 'percentage', 'value' => 95]))->calculateDiscountAmount(1100))->toBe(1100) // 1045 → 1250 → the whole 1100
        ->and($ninety->calculateDiscountAmount(0))->toBe(0);
});

it('creates a discount attached to multiple meals of the restaurant', function () {
    $mealA = createMeal($this->setup, 1000);
    $mealB = createMeal($this->setup, 2000);
    Sanctum::actingAs($this->setup['admin']);

    $this->postJson('/api/discounts', [
        'name' => 'Summer',
        'type' => 'percentage',
        'value' => 20,
        'max_discount_amount' => 500,
        'meal_ids' => [$mealA->id, $mealB->id],
    ])->assertCreated()->assertJsonCount(2, 'data.meals');
});

it('rejects meals that belong to another restaurant', function () {
    $foreignMeal = createMeal(createRestaurantSetup(), 1000);
    Sanctum::actingAs($this->setup['admin']);

    $this->postJson('/api/discounts', [
        'name' => 'Summer',
        'type' => 'fixed',
        'value' => 100,
        'meal_ids' => [$foreignMeal->id],
    ])->assertUnprocessable()->assertJsonValidationErrors('meal_ids.0');
});

it('rejects invalid percentage values and max amount on fixed discounts', function () {
    Sanctum::actingAs($this->setup['admin']);

    $this->postJson('/api/discounts', ['name' => 'Bad', 'type' => 'percentage', 'value' => 150])
        ->assertJsonValidationErrors('value');

    $this->postJson('/api/discounts', ['name' => 'Bad', 'type' => 'fixed', 'value' => 100, 'max_discount_amount' => 50])
        ->assertJsonValidationErrors('max_discount_amount');
});

it('prevents overlapping active discounts on the same meal', function () {
    $meal = createMeal($this->setup, 1000);
    createDiscount($this->setup, ['starts_at' => now(), 'ends_at' => now()->addDays(10)])->meals()->attach($meal);
    Sanctum::actingAs($this->setup['admin']);

    $this->postJson('/api/discounts', [
        'name' => 'Overlap', 'type' => 'fixed', 'value' => 100,
        'starts_at' => now()->addDays(5)->toDateTimeString(),
        'meal_ids' => [$meal->id],
    ])->assertUnprocessable()->assertJsonValidationErrors('meal_ids');

    $this->postJson('/api/discounts', [
        'name' => 'Later', 'type' => 'fixed', 'value' => 100,
        'starts_at' => now()->addDays(11)->toDateTimeString(),
        'meal_ids' => [$meal->id],
    ])->assertCreated();

    $this->postJson('/api/discounts', [
        'name' => 'Inactive', 'type' => 'fixed', 'value' => 100, 'is_active' => false,
        'meal_ids' => [$meal->id],
    ])->assertCreated();
});

it('prevents activating a discount that would overlap another on the same meal', function () {
    $meal = createMeal($this->setup, 1000);
    createDiscount($this->setup)->meals()->attach($meal);
    $inactive = createDiscount($this->setup, ['is_active' => false]);
    $inactive->meals()->attach($meal);
    Sanctum::actingAs($this->setup['admin']);

    $this->patchJson("/api/discounts/{$inactive->id}", ['is_active' => true])
        ->assertUnprocessable()->assertJsonValidationErrors('meal_ids');
});

it('replaces a meal discount without deleting the previous discount', function () {
    $meal = createMeal($this->setup, 1000);
    $old = createDiscount($this->setup);
    $old->meals()->attach($meal);
    $new = createDiscount($this->setup, ['type' => 'fixed', 'value' => 100]);
    Sanctum::actingAs($this->setup['admin']);

    $this->putJson("/api/meals/{$meal->id}/discount", ['discount_id' => $new->id])->assertOk();

    expect(Discount::find($old->id))->not->toBeNull()
        ->and($meal->discounts()->pluck('discounts.id')->all())->toBe([$new->id]);
});

it('enforces restaurant ownership on discounts and promo codes', function () {
    $other = createRestaurantSetup();
    $foreignDiscount = createDiscount($other);
    $foreignPromo = createPromoCode($other, ['code' => 'X1X']);
    Sanctum::actingAs($this->setup['admin']);

    $this->getJson("/api/discounts/{$foreignDiscount->id}")->assertForbidden();
    $this->putJson("/api/discounts/{$foreignDiscount->id}", ['value' => 5])->assertForbidden();
    $this->deleteJson("/api/promo-codes/{$foreignPromo->id}")->assertForbidden();
    $this->getJson('/api/discounts')->assertOk()->assertJsonCount(0, 'data');

    $this->putJson("/api/promo-codes/{$foreignPromo->id}", ['value' => 50])->assertForbidden();
    $this->getJson('/api/promo-codes')->assertOk()->assertJsonCount(0, 'data');
});

it('forbids employees from managing discounts', function () {
    $employee = User::create([
        'name' => 'Emp', 'user_name' => 'emp1', 'password' => 'password',
        'restaurant_id' => $this->setup['restaurant']->id, 'branch_id' => $this->setup['branch']->id, 'role' => 'employee',
    ]);
    Sanctum::actingAs($employee);

    $this->getJson('/api/discounts')->assertForbidden();
});

it('applies automatic meal discounts on orders ignoring frontend prices', function () {
    $meal = createMeal($this->setup, 10000, [['name' => 'Cheese', 'price' => 1000]]);
    createDiscount($this->setup, ['value' => 20])->meals()->attach($meal);

    $response = placeOrder($this->setup, [[
        'meal_id' => $meal->id,
        'quantity' => 2,
        'selected_options' => [['name' => 'Cheese', 'price' => 0]],
    ]], ['total_price' => 1, 'subtotal' => 1])->assertCreated();

    $order = Order::with('items')->find($response->json('data.id'));
    $item = $order->items->first();

    expect($order->subtotal)->toBe(22000)
        ->and($order->meal_discount_total)->toBe(4000)
        ->and($order->total_price)->toBe(18000)
        ->and($item->original_unit_price)->toBe(11000)
        ->and($item->unit_price)->toBe(9000)
        ->and($item->discount_amount)->toBe(4000);
});

it('ignores discounts that are inactive, scheduled or expired', function () {
    $meal = createMeal($this->setup, 10000);
    createDiscount($this->setup, ['starts_at' => now()->addDay()])->meals()->attach($meal);
    createDiscount($this->setup, ['ends_at' => now()->subDay(), 'starts_at' => now()->subDays(3)])->meals()->attach($meal);

    $response = placeOrder($this->setup, [['meal_id' => $meal->id, 'quantity' => 1]])->assertCreated();

    expect($response->json('data.total_price'))->toBe(10000);
});

it('applies a promo code to the subtotal after meal discounts', function () {
    $meal = createMeal($this->setup, 10000);
    createDiscount($this->setup, ['type' => 'fixed', 'value' => 2000])->meals()->attach($meal);
    createPromoCode($this->setup, ['code' => 'half', 'value' => 50, 'max_discount_amount' => 5000]);

    $response = placeOrder($this->setup, [['meal_id' => $meal->id, 'quantity' => 1]], ['promo_code' => ' Half '])
        ->assertCreated();

    $order = Order::find($response->json('data.id'));

    expect($order->subtotal)->toBe(10000)
        ->and($order->meal_discount_total)->toBe(2000)
        ->and($order->promo_discount_amount)->toBe(4000)
        ->and($order->promo_code)->toBe('HALF')
        ->and($order->total_price)->toBe(4000);
});

it('rejects promo codes that are inactive, expired, below minimum or from another restaurant', function () {
    $meal = createMeal($this->setup, 1000);
    createPromoCode($this->setup, ['code' => 'OFF', 'is_active' => false]);
    createPromoCode($this->setup, ['code' => 'OLD', 'expires_at' => now()->subMinute()]);
    createPromoCode($this->setup, ['code' => 'BIG', 'min_order_amount' => 5000]);
    createPromoCode(createRestaurantSetup(), ['code' => 'FOREIGN']);

    foreach (['OFF', 'OLD', 'BIG', 'FOREIGN', 'NOPE'] as $code) {
        placeOrder($this->setup, [['meal_id' => $meal->id, 'quantity' => 1]], ['promo_code' => $code])
            ->assertUnprocessable()->assertJsonValidationErrors('promo_code');
    }

    expect(Order::count())->toBe(0);
});

it('enforces total and per-customer usage limits', function () {
    $meal = createMeal($this->setup, 1000);
    createPromoCode($this->setup, ['code' => 'ONCE', 'usage_limit' => 1]);
    createPromoCode($this->setup, ['code' => 'PERCUST', 'usage_limit_per_customer' => 1]);
    $items = [['meal_id' => $meal->id, 'quantity' => 1]];

    placeOrder($this->setup, $items, ['promo_code' => 'ONCE'])->assertCreated();
    placeOrder($this->setup, $items, ['promo_code' => 'ONCE'])->assertJsonValidationErrors('promo_code');

    placeOrder($this->setup, $items, ['promo_code' => 'PERCUST', 'customer_phone_number' => null])->assertJsonValidationErrors('customer_phone_number');
    placeOrder($this->setup, $items, ['promo_code' => 'PERCUST', 'customer_phone_number' => '07701234567'])->assertCreated();
    placeOrder($this->setup, $items, ['promo_code' => 'PERCUST', 'customer_phone_number' => '07701234567'])->assertJsonValidationErrors('promo_code');
    placeOrder($this->setup, $items, ['promo_code' => 'PERCUST', 'customer_phone_number' => '07711234567'])->assertCreated();
});

it('releases promo usage when an order is cancelled', function () {
    $meal = createMeal($this->setup, 1000);
    createPromoCode($this->setup, ['code' => 'ONCE', 'usage_limit' => 1]);
    $items = [['meal_id' => $meal->id, 'quantity' => 1]];

    $orderId = placeOrder($this->setup, $items, ['promo_code' => 'ONCE'])->json('data.id');
    Order::find($orderId)->update(['status' => 'cancelled']);

    placeOrder($this->setup, $items, ['promo_code' => 'ONCE'])->assertCreated();
});

it('preserves historical order discounts when discounts change or are deleted', function () {
    $meal = createMeal($this->setup, 10000);
    $discount = createDiscount($this->setup, ['value' => 10]);
    $discount->meals()->attach($meal);

    $orderId = placeOrder($this->setup, [['meal_id' => $meal->id, 'quantity' => 1]])->json('data.id');

    $discount->update(['value' => 90]);
    $meal->update(['price' => 50000]);
    $discount->delete();

    $order = Order::with('items')->find($orderId);

    expect($order->total_price)->toBe(9000)
        ->and($order->meal_discount_total)->toBe(1000)
        ->and($order->items->first()->discount_amount)->toBe(1000)
        ->and($order->items->first()->discount_id)->toBeNull();
});

it('deletes discounts and promo codes independently of each other', function () {
    $discount = createDiscount($this->setup);
    $promoCode = createPromoCode($this->setup, ['code' => 'KEEP']);
    Sanctum::actingAs($this->setup['admin']);

    $this->deleteJson("/api/discounts/{$discount->id}")->assertOk();

    expect(PromoCode::find($promoCode->id))->not->toBeNull();
});

it('validates promo code type, value and maximum discount', function () {
    Sanctum::actingAs($this->setup['admin']);

    $this->postJson('/api/promo-codes', ['code' => 'BAD1', 'type' => 'percentage', 'value' => 150])
        ->assertJsonValidationErrors('value');

    $this->postJson('/api/promo-codes', ['code' => 'BAD2', 'type' => 'fixed', 'value' => 100, 'max_discount_amount' => 50])
        ->assertJsonValidationErrors('max_discount_amount');

    $this->postJson('/api/promo-codes', ['code' => 'BAD3', 'value' => 10])
        ->assertJsonValidationErrors('type');

    $this->postJson('/api/promo-codes', ['code' => 'GOOD', 'type' => 'percentage', 'value' => 20, 'max_discount_amount' => 3000])
        ->assertCreated()
        ->assertJsonPath('data.type', 'percentage')
        ->assertJsonPath('data.value', 20)
        ->assertJsonPath('data.max_discount_amount', 3000)
        ->assertJsonMissingPath('data.discount_id');
});

it('applies a fixed promo code without exceeding the order subtotal', function () {
    $meal = createMeal($this->setup, 3000);
    createPromoCode($this->setup, ['code' => 'BIGFIXED', 'type' => 'fixed', 'value' => 5000]);

    $response = placeOrder($this->setup, [['meal_id' => $meal->id, 'quantity' => 1]], ['promo_code' => 'BIGFIXED'])
        ->assertCreated();

    expect($response->json('data.promo_discount_amount'))->toBe(3000)
        ->and($response->json('data.total_price'))->toBe(0);
});

it('enforces unique promo codes per restaurant case-insensitively', function () {
    Sanctum::actingAs($this->setup['admin']);

    $this->postJson('/api/promo-codes', ['code' => 'save10', 'type' => 'percentage', 'value' => 10])
        ->assertCreated()->assertJsonPath('data.code', 'SAVE10');

    $this->postJson('/api/promo-codes', ['code' => 'SAVE10', 'type' => 'percentage', 'value' => 10])
        ->assertJsonValidationErrors('code');
});

it('returns a server-side price quote', function () {
    $meal = createMeal($this->setup, 10000);
    createDiscount($this->setup, ['value' => 10])->meals()->attach($meal);
    createPromoCode($this->setup, ['code' => 'K', 'type' => 'fixed', 'value' => 1000]);

    $this->postJson("/api/restaurants/{$this->setup['restaurant']->id}/orders/quote", [
        'items' => [['meal_id' => $meal->id, 'quantity' => 2]],
        'promo_code' => 'k',
    ])->assertOk()
        ->assertJsonPath('data.subtotal', 20000)
        ->assertJsonPath('data.meal_discount_total', 2000)
        ->assertJsonPath('data.promo_discount_amount', 1000)
        ->assertJsonPath('data.total_price', 17000);

    expect(Order::count())->toBe(0);
});

it('shows discounted prices on the public menu', function () {
    $meal = createMeal($this->setup, 10000);
    createDiscount($this->setup, ['value' => 25])->meals()->attach($meal);

    $this->getJson("/api/restaurant/public-data?slug={$this->setup['restaurant']->slug}")
        ->assertOk()
        ->assertJsonPath('meals.0.discounted_price', 7500)
        ->assertJsonPath('meals.0.active_discount.value', 25);
});

it('rejects invalid phone numbers for delivery orders', function (string $phoneNumber) {
    $items = [['meal_id' => createMeal($this->setup, 5000)->id, 'quantity' => 1]];

    placeOrder($this->setup, $items, [
        'order_type' => 'delivery',
        'address' => 'Baghdad',
        'customer_phone_number' => $phoneNumber,
    ])->assertUnprocessable()->assertJsonValidationErrors('customer_phone_number');
})->with(['abc', '123', '0770', '077012345678', '06701234567', '07201234567', '+1 202 555 0101']);

it('accepts and normalizes valid Iraqi phone numbers for delivery orders', function (string $phoneNumber) {
    $items = [['meal_id' => createMeal($this->setup, 5000)->id, 'quantity' => 1]];

    placeOrder($this->setup, $items, [
        'order_type' => 'delivery',
        'address' => 'Baghdad',
        'delivery_area_id' => deliverableAreaId($this->setup['branch']),
        'customer_phone_number' => $phoneNumber,
    ])->assertCreated();

    expect(Order::latest('id')->first()->customer_phone_number)->toBe('07701234567');
})->with(['07701234567', '0770 123 4567', '0770-123-4567', '+9647701234567', '009647701234567', '+964 770 123 4567']);
