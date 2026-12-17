<?php

use App\Enums\SubscriptionType;
use App\Models\Category;
use App\Models\Restaurant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->restaurant = Restaurant::create(['name' => 'Sort Resto', 'slug' => 'sort-'.Str::lower(Str::random(6))]);
    $this->restaurant->changeSubscriptionType(SubscriptionType::Pro);

    Sanctum::actingAs(User::create([
        'name' => 'Owner',
        'user_name' => Str::random(10),
        'password' => 'password',
        'restaurant_id' => $this->restaurant->id,
        'role' => 'admin',
    ]));
});

function categoryNames($response): array
{
    return collect($response->json())->pluck('name')->all();
}

it('puts each new category after the last one', function () {
    $this->postJson('/api/categories', ['name' => 'Burgers'])->assertCreated()->assertJsonPath('sort_order', 0);
    $this->postJson('/api/categories', ['name' => 'Drinks'])->assertCreated()->assertJsonPath('sort_order', 1);
    $this->postJson('/api/categories', ['name' => 'Desserts'])->assertCreated()->assertJsonPath('sort_order', 2);

    // Another restaurant's categories do not shift the numbering.
    $other = Restaurant::create(['name' => 'Other', 'slug' => 'other-'.Str::lower(Str::random(6))]);
    expect(Category::create(['name' => 'Foreign', 'restaurant_id' => $other->id])->sort_order)->toBe(0);
});

it('lists categories by sort order for the owner and on the public menu', function () {
    Category::create(['name' => 'Drinks', 'restaurant_id' => $this->restaurant->id, 'sort_order' => 2]);
    Category::create(['name' => 'Burgers', 'restaurant_id' => $this->restaurant->id, 'sort_order' => 0]);
    Category::create(['name' => 'Desserts', 'restaurant_id' => $this->restaurant->id, 'sort_order' => 1]);

    expect(categoryNames($this->getJson('/api/categories')->assertOk()))
        ->toBe(['Burgers', 'Desserts', 'Drinks']);

    $public = $this->getJson('/api/restaurant/public-data?slug='.$this->restaurant->slug)->assertOk();
    expect(collect($public->json('categories'))->pluck('name')->all())
        ->toBe(['Burgers', 'Desserts', 'Drinks']);
});

it('changes one category\'s sort order without renaming it', function () {
    $category = Category::create(['name' => 'Burgers', 'restaurant_id' => $this->restaurant->id]);

    $this->putJson("/api/categories/{$category->id}", ['sort_order' => 5])
        ->assertOk()
        ->assertJsonPath('sort_order', 5)
        ->assertJsonPath('name', 'Burgers');
});

it('reorders all categories in one request', function () {
    $a = Category::create(['name' => 'Burgers', 'restaurant_id' => $this->restaurant->id]);
    $b = Category::create(['name' => 'Drinks', 'restaurant_id' => $this->restaurant->id]);
    $c = Category::create(['name' => 'Desserts', 'restaurant_id' => $this->restaurant->id]);

    $response = $this->putJson('/api/categories/reorder', ['ids' => [$c->id, $a->id, $b->id]])->assertOk();

    expect(categoryNames($response))->toBe(['Desserts', 'Burgers', 'Drinks']);
    expect(categoryNames($this->getJson('/api/categories')))->toBe(['Desserts', 'Burgers', 'Drinks']);
});

it('refuses a reorder that is missing categories or includes another restaurant\'s', function () {
    $a = Category::create(['name' => 'Burgers', 'restaurant_id' => $this->restaurant->id]);
    $b = Category::create(['name' => 'Drinks', 'restaurant_id' => $this->restaurant->id]);
    $other = Restaurant::create(['name' => 'Other', 'slug' => 'other-'.Str::lower(Str::random(6))]);
    $foreign = Category::create(['name' => 'Foreign', 'restaurant_id' => $other->id]);

    $this->putJson('/api/categories/reorder', ['ids' => [$b->id]])->assertStatus(422);
    $this->putJson('/api/categories/reorder', ['ids' => [$b->id, $foreign->id]])->assertStatus(422);
    $this->putJson('/api/categories/reorder', ['ids' => [$b->id, $b->id]])->assertStatus(422);

    expect($a->fresh()->sort_order)->toBe(0);
    expect($b->fresh()->sort_order)->toBe(1);
});
