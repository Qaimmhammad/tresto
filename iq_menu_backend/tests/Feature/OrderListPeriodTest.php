<?php

use App\Enums\SubscriptionType;
use App\Models\Branch;
use App\Models\Order;
use App\Models\Restaurant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->restaurant = Restaurant::create(['name' => 'Period Resto', 'slug' => 'period-'.Str::lower(Str::random(6))]);
    $this->restaurant->changeSubscriptionType(SubscriptionType::Pro);
    $branch = Branch::create(['name' => 'Main', 'address' => 'Street 1', 'restaurant_id' => $this->restaurant->id]);

    $createOrder = function (string $customerName, $createdAt) use ($branch): void {
        $order = Order::create([
            'restaurant_id' => $this->restaurant->id,
            'branch_id' => $branch->id,
            'customer_name' => $customerName,
            'order_type' => 'pickup',
            'status' => 'completed',
            'total_price' => 1000,
        ]);
        $order->forceFill(['created_at' => $createdAt])->save();
    };

    $createOrder('Today', now());
    $createOrder('Last year', now()->subYear());

    Sanctum::actingAs(User::create([
        'name' => 'Owner',
        'user_name' => Str::random(10),
        'password' => 'password',
        'restaurant_id' => $this->restaurant->id,
        'role' => 'admin',
    ]));
});

it('returns every order, including older ones, for period=all', function () {
    $this->getJson('/api/orders/get?period=all')
        ->assertOk()
        ->assertJsonPath('period', 'all')
        ->assertJsonCount(2, 'data');
});

it('defaults to today when the period is missing or empty', function (string $query) {
    $this->getJson('/api/orders/get'.$query)
        ->assertOk()
        ->assertJsonPath('period', 'today')
        ->assertJsonCount(1, 'data')
        ->assertJsonPath('data.0.customer_name', 'Today');
})->with(['missing' => '', 'empty' => '?period=']);

it('rejects an unknown period', function () {
    $this->getJson('/api/orders/get?period=decade')->assertUnprocessable();
});
