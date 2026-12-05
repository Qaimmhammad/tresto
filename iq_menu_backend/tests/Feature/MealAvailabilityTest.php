<?php

use App\Enums\SubscriptionType;
use App\Models\Category;
use App\Models\Meal;
use App\Models\Restaurant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->restaurant = Restaurant::create(['name' => 'Availability Resto', 'slug' => 'availability-'.Str::lower(Str::random(6))]);
    $this->restaurant->changeSubscriptionType(SubscriptionType::Pro);
    $category = Category::create(['name' => 'Burgers', 'restaurant_id' => $this->restaurant->id]);

    $this->meal = Meal::create([
        'restaurant_id' => $this->restaurant->id,
        'category_id' => $category->id,
        'name' => 'Mushroom burger',
        'description' => 'With cheese',
        'price' => 7000,
        'is_available' => true,
    ]);

    Sanctum::actingAs(User::create([
        'name' => 'Owner',
        'user_name' => Str::random(10),
        'password' => 'password',
        'restaurant_id' => $this->restaurant->id,
        'role' => 'admin',
    ]));
});

it('turns a meal off and on with only the availability flag', function () {
    $this->patchJson("/api/meals/{$this->meal->id}/availability", ['is_available' => false])
        ->assertOk()
        ->assertExactJson(['data' => ['id' => $this->meal->id, 'is_available' => false]]);

    expect($this->meal->fresh()->is_available)->toBeFalse();

    $this->patchJson("/api/meals/{$this->meal->id}/availability", ['is_available' => true])->assertOk();

    expect($this->meal->fresh()->is_available)->toBeTrue();
});

it('changes nothing but the availability', function () {
    $before = $this->meal->fresh()->only(['name', 'description', 'price', 'category_id', 'options', 'image_url']);

    $this->patchJson("/api/meals/{$this->meal->id}/availability", [
        'is_available' => false,
        'name' => 'Hacked',
        'price' => 1,
    ])->assertOk();

    expect($this->meal->fresh()->only(array_keys($before)))->toBe($before);
});

it('refuses to change another restaurant\'s meal', function () {
    $other = Restaurant::create(['name' => 'Other', 'slug' => 'other-'.Str::lower(Str::random(6))]);
    $otherCategory = Category::create(['name' => 'Other', 'restaurant_id' => $other->id]);
    $otherMeal = Meal::create([
        'restaurant_id' => $other->id,
        'category_id' => $otherCategory->id,
        'name' => 'Other meal',
        'price' => 1000,
        'is_available' => true,
    ]);

    $this->patchJson("/api/meals/{$otherMeal->id}/availability", ['is_available' => false])->assertForbidden();

    expect($otherMeal->fresh()->is_available)->toBeTrue();
});

it('requires a boolean availability', function (array $payload) {
    $this->patchJson("/api/meals/{$this->meal->id}/availability", $payload)
        ->assertUnprocessable()
        ->assertJsonValidationErrors('is_available');
})->with([
    'missing' => [[]],
    'not a boolean' => [['is_available' => 'maybe']],
]);
