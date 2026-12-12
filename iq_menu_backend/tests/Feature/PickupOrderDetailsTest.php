<?php

use App\Enums\SubscriptionType;
use App\Models\Branch;
use App\Models\Category;
use App\Models\Meal;
use App\Models\Order;
use App\Models\Restaurant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->restaurant = Restaurant::create(['name' => 'Pickup Resto', 'slug' => 'pickup-'.Str::lower(Str::random(6))]);
    $this->restaurant->changeSubscriptionType(SubscriptionType::Pro);
    $this->branch = Branch::create(['name' => 'Main', 'address' => 'Street 1', 'restaurant_id' => $this->restaurant->id]);
    $category = Category::create(['name' => 'Food', 'restaurant_id' => $this->restaurant->id]);
    $this->meal = Meal::create([
        'restaurant_id' => $this->restaurant->id,
        'category_id' => $category->id,
        'name' => 'Burger',
        'price' => 5000,
    ]);
});

function postPickupOrder(array $extra = [])
{
    return test()->postJson('/api/branches/orders/'.test()->branch->id, [
        'order_type' => 'pickup',
        'customer_name' => 'Ali',
        'customer_phone_number' => '07701234567',
        'items' => [['meal_id' => test()->meal->id, 'quantity' => 1]],
        ...$extra,
    ]);
}

it('requires a phone number for pickup orders', function () {
    postPickupOrder(['customer_phone_number' => null])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('customer_phone_number');
});

it('rejects an invalid phone number for pickup orders', function () {
    postPickupOrder(['customer_phone_number' => '12345'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('customer_phone_number');
});

it('normalizes the pickup phone number like delivery', function () {
    $response = postPickupOrder(['customer_phone_number' => '+964 770 123 4567'])->assertCreated();

    expect(Order::findOrFail($response->json('data.id'))->customer_phone_number)->toBe('07701234567');
});

it('stores the pickup arrival time in its own column, apart from the notes', function () {
    $response = postPickupOrder(['arrival_minutes' => 30, 'description' => 'No onion'])->assertCreated();

    $order = Order::findOrFail($response->json('data.id'));

    expect($order->arrival_minutes)->toBe(30)
        ->and($order->description)->toBe('No onion');
});

it('rejects an out-of-range arrival time', function () {
    postPickupOrder(['arrival_minutes' => 0])->assertJsonValidationErrors('arrival_minutes');
    postPickupOrder(['arrival_minutes' => 1000])->assertJsonValidationErrors('arrival_minutes');
});

it('shows the arrival time on the tracking page and to the restaurant', function () {
    $response = postPickupOrder(['arrival_minutes' => 45])->assertCreated();
    $order = Order::findOrFail($response->json('data.id'));

    $this->getJson("/api/order-tracking/{$order->tracking_token}")
        ->assertOk()
        ->assertJsonPath('data.arrival_minutes', 45);

    Sanctum::actingAs(User::create([
        'name' => 'Staff',
        'user_name' => Str::random(10),
        'password' => 'password',
        'restaurant_id' => $this->restaurant->id,
        'role' => 'admin',
    ]));

    $this->getJson("/api/orders/{$order->id}")
        ->assertOk()
        ->assertJsonPath('data.arrival_minutes', 45);
});
