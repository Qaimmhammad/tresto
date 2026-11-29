<?php

use App\Enums\RestaurantStatus;
use App\Models\Branch;
use App\Models\Order;
use App\Models\Restaurant;
use App\Models\RestaurantSetting;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;

uses(RefreshDatabase::class);

function featuredRestaurant(string $name, int $orderCount, bool $withSettings = true): Restaurant
{
    $restaurant = Restaurant::create(['name' => $name, 'slug' => Str::slug($name).'-'.Str::lower(Str::random(4))]);

    if ($withSettings) {
        RestaurantSetting::create([
            'restaurant_id' => $restaurant->id,
            'primary_color' => '#000000',
            'logo_url' => "https://cdn.example.com/{$restaurant->slug}.png",
            'title' => $name,
        ]);
    }

    $branch = Branch::create(['name' => 'Main', 'address' => 'Street', 'restaurant_id' => $restaurant->id]);

    for ($i = 0; $i < $orderCount; $i++) {
        Order::create([
            'restaurant_id' => $restaurant->id, 'branch_id' => $branch->id, 'customer_name' => 'Ali',
            'order_type' => 'pickup', 'status' => 'pending', 'total_price' => 1000,
        ]);
    }

    return $restaurant;
}

it('lists active restaurants with logos ordered by most orders', function () {
    $quiet = featuredRestaurant('Quiet', 1);
    $busy = featuredRestaurant('Busy', 3);
    $new = featuredRestaurant('New', 0);

    $this->getJson('/api/restaurants/featured')
        ->assertOk()
        ->assertJsonCount(3)
        ->assertJsonPath('0.id', $busy->id)
        ->assertJsonPath('0.name', 'Busy')
        ->assertJsonPath('0.logo_url', "https://cdn.example.com/{$busy->slug}.png")
        ->assertJsonPath('1.id', $quiet->id)
        ->assertJsonPath('2.id', $new->id)
        ->assertJsonMissingPath('0.orders_count');
});

it('hides suspended restaurants and restaurants without settings', function () {
    featuredRestaurant('Suspended', 5)->changeStatus(RestaurantStatus::Suspended);
    featuredRestaurant('No Settings', 5, withSettings: false);
    $visible = featuredRestaurant('Visible', 1);

    $this->getJson('/api/restaurants/featured')
        ->assertOk()
        ->assertJsonCount(1)
        ->assertJsonPath('0.id', $visible->id);
});
