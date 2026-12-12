<?php

use App\Enums\BusinessType;
use App\Enums\SubscriptionType;
use App\Models\Restaurant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

function businessTypeRegistrationPayload(array $restaurant): array
{
    return [
        'restaurant' => ['name' => 'Test Place', ...$restaurant],
        'admin' => ['name' => 'Admin', 'user_name' => 'admin_'.Str::random(8), 'password' => 'password', 'phone' => '07701234567'],
        'settings' => ['logo_url' => 'https://example.com/logo.png', 'title' => 'Test Place', 'primary_color' => '#B42318'],
    ];
}

it('defaults the business type to restaurant', function () {
    $this->postJson('/api/restaurant', businessTypeRegistrationPayload([]))
        ->assertCreated()
        ->assertJsonPath('restaurant.business_type', 'restaurant');

    expect(Restaurant::first()->business_type)->toBe(BusinessType::Restaurant);
});

it('stores the chosen business type on registration', function () {
    $this->postJson('/api/restaurant', businessTypeRegistrationPayload(['business_type' => 'juice_ice_cream_shop']))
        ->assertCreated()
        ->assertJsonPath('restaurant.business_type', 'juice_ice_cream_shop');

    expect(Restaurant::first()->business_type)->toBe(BusinessType::JuiceIceCreamShop);
});

it('rejects an unknown business type', function () {
    $this->postJson('/api/restaurant', businessTypeRegistrationPayload(['business_type' => 'bar']))
        ->assertUnprocessable()
        ->assertJsonValidationErrors('restaurant.business_type');
});

it('returns the business type from the public slug endpoint', function () {
    Restaurant::create(['name' => 'Cafe One', 'slug' => 'cafe-one', 'business_type' => BusinessType::Cafe]);

    $this->getJson('/api/restaurant/slug?slug=cafe-one')
        ->assertOk()
        ->assertJsonPath('restaurant.business_type', 'cafe');
});

it('lets the admin change the business type', function () {
    $restaurant = Restaurant::create(['name' => 'Bakery One', 'slug' => 'bakery-one']);
    $restaurant->changeSubscriptionType(SubscriptionType::Basic);
    Sanctum::actingAs(User::create([
        'name' => 'Admin', 'user_name' => 'admin_bt', 'password' => 'password',
        'restaurant_id' => $restaurant->id, 'role' => 'admin',
    ]));

    $this->putJson("/api/restaurant/{$restaurant->id}", ['name' => 'Bakery One', 'business_type' => 'bakery'])
        ->assertOk()
        ->assertJsonPath('business_type', 'bakery');

    expect($restaurant->fresh()->business_type)->toBe(BusinessType::Bakery);
});

it('has an Arabic and English label for every business type', function () {
    foreach (BusinessType::cases() as $type) {
        expect($type->arabicLabel())->not->toBeEmpty()
            ->and($type->englishLabel())->not->toBeEmpty();
    }

    expect(BusinessType::values())->toBe([
        'restaurant', 'cafe', 'bakery', 'dessert_shop', 'juice_ice_cream_shop', 'cloud_kitchen',
    ]);
});
