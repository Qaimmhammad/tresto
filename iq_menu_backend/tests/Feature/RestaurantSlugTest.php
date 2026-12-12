<?php

use App\Enums\SubscriptionType;
use App\Models\Branch;
use App\Models\Restaurant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Illuminate\Testing\TestResponse;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

function registerRestaurant(string $name): TestResponse
{
    return test()->postJson('/api/restaurant', [
        'restaurant' => ['name' => $name],
        'admin' => ['name' => 'Admin', 'user_name' => 'admin_'.Str::random(8), 'password' => 'password', 'phone' => '07701234567'],
        'settings' => ['logo_url' => 'https://example.com/logo.png', 'title' => $name, 'primary_color' => '#B42318'],
    ]);
}

it('gives restaurants with the same (or equivalent) name unique slugs', function () {
    registerRestaurant('مطعم الريف')->assertCreated()->assertJsonPath('restaurant.slug', 'mtaam-alryf');
    registerRestaurant('مَطعَم الرِّيف')->assertCreated()->assertJsonPath('restaurant.slug', 'mtaam-alryf-2');
    registerRestaurant('مطعم الريف')->assertCreated()->assertJsonPath('restaurant.slug', 'mtaam-alryf-3');
});

it('never creates an empty slug for names without transliterable characters', function () {
    $slug = registerRestaurant('🍕🍕🍕')->assertCreated()->json('restaurant.slug');

    expect($slug)->toStartWith('restaurant-')
        ->and(strlen($slug))->toBeGreaterThan(strlen('restaurant-'));
});

it('keeps the slug when a restaurant is renamed', function () {
    $restaurant = Restaurant::create(['name' => 'Old Name', 'slug' => 'old-name']);
    $restaurant->changeSubscriptionType(SubscriptionType::Basic);
    $admin = User::create([
        'name' => 'Admin', 'user_name' => 'admin_rename', 'password' => 'password',
        'restaurant_id' => $restaurant->id, 'role' => 'admin',
    ]);
    Sanctum::actingAs($admin);

    $this->putJson("/api/restaurant/{$restaurant->id}", ['name' => 'Brand New Name'])->assertOk();

    expect($restaurant->fresh())
        ->name->toBe('Brand New Name')
        ->slug->toBe('old-name');
});

it('lists public branches by slug and serves a single branch by id', function () {
    $restaurant = Restaurant::create(['name' => 'Demo', 'slug' => 'demo']);
    $branch = Branch::create(['name' => 'Main', 'address' => 'Baghdad', 'restaurant_id' => $restaurant->id]);

    $this->getJson('/api/restaurants/demo/branches')
        ->assertOk()
        ->assertJsonPath('0.id', $branch->id);

    $this->getJson('/api/restaurants/missing/branches')->assertNotFound();

    Sanctum::actingAs(User::create([
        'name' => 'Admin', 'user_name' => 'admin_branch', 'password' => 'password',
        'restaurant_id' => $restaurant->id, 'role' => 'admin',
    ]));

    $this->getJson("/api/branches/{$branch->id}")
        ->assertOk()
        ->assertJsonPath('data.id', $branch->id);
});
