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
    $this->restaurant = Restaurant::create(['name' => 'Category Resto', 'slug' => 'category-'.Str::lower(Str::random(6))]);
    $this->restaurant->changeSubscriptionType(SubscriptionType::Pro);

    $this->burgers = Category::create(['name' => 'Burgers', 'restaurant_id' => $this->restaurant->id]);
    $this->sandwiches = Category::create(['name' => 'Sandwiches', 'restaurant_id' => $this->restaurant->id]);

    $this->meal = Meal::create([
        'restaurant_id' => $this->restaurant->id,
        'category_id' => $this->burgers->id,
        'name' => 'Mushroom burger',
        'price' => 7000,
    ]);

    Sanctum::actingAs(User::create([
        'name' => 'Owner',
        'user_name' => Str::random(10),
        'password' => 'password',
        'restaurant_id' => $this->restaurant->id,
        'role' => 'admin',
    ]));
});

it('moves a meal to another category of the same restaurant', function () {
    $this->putJson("/api/meals/{$this->meal->id}", [
        'category_id' => $this->sandwiches->id,
        'name' => 'Mushroom burger',
        'price' => 7000,
    ])->assertOk();

    expect($this->meal->fresh()->category_id)->toBe($this->sandwiches->id);
});

it('refuses to move a meal into another restaurant\'s category', function () {
    $otherRestaurant = Restaurant::create(['name' => 'Other', 'slug' => 'other-'.Str::lower(Str::random(6))]);
    $foreignCategory = Category::create(['name' => 'Foreign', 'restaurant_id' => $otherRestaurant->id]);

    $this->putJson("/api/meals/{$this->meal->id}", [
        'category_id' => $foreignCategory->id,
        'name' => 'Mushroom burger',
        'price' => 7000,
    ])->assertNotFound();

    expect($this->meal->fresh()->category_id)->toBe($this->burgers->id);
});
