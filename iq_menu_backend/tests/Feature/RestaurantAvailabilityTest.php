<?php

use App\Enums\RestaurantStatus;
use App\Enums\SubscriptionType;
use App\Models\Branch;
use App\Models\Category;
use App\Models\Meal;
use App\Models\Order;
use App\Models\Restaurant;
use App\Models\Table;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->restaurant = Restaurant::create(['name' => 'Open Place', 'slug' => 'open-place']);
    // Pro includes tables, so dine-in orders are allowed.
    $this->restaurant->changeSubscriptionType(SubscriptionType::Pro);
    $this->restaurant->settings()->create(['logo_url' => '', 'title' => 'Open Place', 'primary_color' => '#B42318']);
    $this->branch = Branch::create(['name' => 'Main', 'address' => 'Street', 'restaurant_id' => $this->restaurant->id]);
    $category = Category::create(['name' => 'Food', 'restaurant_id' => $this->restaurant->id]);
    $this->meal = Meal::create([
        'restaurant_id' => $this->restaurant->id, 'category_id' => $category->id, 'name' => 'Burger', 'price' => 5000,
    ]);
    $this->table = Table::create([
        'branch_id' => $this->branch->id, 'table_number' => '1', 'qr_code' => 'https://eatro.org/t/abc',
    ]);
    $this->owner = User::create([
        'name' => 'Owner', 'user_name' => 'owner_open', 'password' => 'password',
        'restaurant_id' => $this->restaurant->id, 'role' => 'admin',
    ]);
});

function availabilityItems(Meal $meal): array
{
    return [['meal_id' => $meal->id, 'quantity' => 1]];
}

function placePickupOrderFor($test)
{
    return $test->postJson("/api/branches/orders/{$test->branch->id}", [
        'order_type' => 'pickup',
        'customer_name' => 'Ali',
        'customer_phone_number' => '07701234567',
        'items' => availabilityItems($test->meal),
    ]);
}

function placeDineInOrderFor($test)
{
    return $test->postJson("/api/t/{$test->table->id}/orders", [
        'customer_name' => 'Ali',
        'items' => availabilityItems($test->meal),
    ]);
}

it('accepts orders from an active, open restaurant', function () {
    placePickupOrderFor($this)->assertCreated();
    placeDineInOrderFor($this)->assertCreated();

    expect(Order::count())->toBe(2);
});

it('lets the restaurant admin close and reopen the restaurant', function () {
    Sanctum::actingAs($this->owner);

    $this->patchJson('/api/restaurant/availability', ['is_manually_closed' => true])
        ->assertOk()
        ->assertJsonPath('is_manually_closed', true)
        ->assertJsonPath('status', 'active')
        ->assertJsonPath('availability.accepts_orders', false)
        ->assertJsonPath('availability.reason', 'temporarily_closed');

    $this->patchJson('/api/restaurant/availability', ['is_manually_closed' => false])
        ->assertOk()
        ->assertJsonPath('availability.accepts_orders', true);
});

it('rejects every order path while temporarily closed, but keeps the menu public', function () {
    $this->restaurant->setManuallyClosed(true);

    placePickupOrderFor($this)
        ->assertStatus(409)
        ->assertJsonPath('code', 'restaurant_unavailable')
        ->assertJsonPath('reason', 'temporarily_closed');

    placeDineInOrderFor($this)
        ->assertStatus(409)
        ->assertJsonPath('reason', 'temporarily_closed');

    $this->postJson("/api/restaurants/{$this->restaurant->id}/orders/quote", ['items' => availabilityItems($this->meal)])
        ->assertStatus(409);

    expect(Order::count())->toBe(0);

    $this->getJson('/api/restaurant/public-data?slug=open-place')->assertOk()->assertJsonCount(1, 'meals');
    $this->getJson('/api/restaurant/slug?slug=open-place')
        ->assertOk()
        ->assertJsonPath('restaurant.availability.accepts_orders', false)
        ->assertJsonPath('restaurant.availability.reason', 'temporarily_closed');
});

it('rejects orders for suspended and inactive restaurants even when manually open', function (string $status) {
    $this->restaurant->changeStatus(RestaurantStatus::from($status));

    expect($this->restaurant->is_manually_closed)->toBeFalse();

    placePickupOrderFor($this)->assertStatus(409)->assertJsonPath('reason', $status);
    placeDineInOrderFor($this)->assertStatus(409)->assertJsonPath('reason', $status);

    expect(Order::count())->toBe(0);
})->with(['suspended', 'inactive']);

it('keeps platform status precedence over a manual reopen', function () {
    $this->restaurant->changeStatus(RestaurantStatus::Suspended);
    $this->restaurant->setManuallyClosed(false);

    expect($this->restaurant->fresh()->orderUnavailableReason()?->value)->toBe('suspended');
});

it('does not let restaurant admins change platform status or subscription', function () {
    Sanctum::actingAs($this->owner);

    $this->putJson("/api/restaurant/{$this->restaurant->id}", [
        'name' => 'Open Place', 'status' => 'suspended', 'subscription_type' => 'basic',
    ])->assertOk();

    $this->patchJson('/api/restaurant/availability', [
        'is_manually_closed' => false, 'status' => 'inactive', 'subscription_type' => 'pro',
    ])->assertOk();

    $this->restaurant->refresh();

    expect($this->restaurant->status)->toBe(RestaurantStatus::Active)
        ->and($this->restaurant->subscription_type->value)->toBe('pro');
});

it('only lets restaurant admins toggle availability', function () {
    $employee = User::create([
        'name' => 'Emp', 'user_name' => 'emp_open', 'password' => 'password',
        'restaurant_id' => $this->restaurant->id, 'branch_id' => $this->branch->id, 'role' => 'employee',
    ]);
    Sanctum::actingAs($employee);

    $this->patchJson('/api/restaurant/availability', ['is_manually_closed' => true])->assertForbidden();
});

it('exposes the restaurant with its availability on the current user endpoint', function () {
    Sanctum::actingAs($this->owner);

    $this->getJson('/api/user')
        ->assertOk()
        ->assertJsonPath('restaurant.id', $this->restaurant->id)
        ->assertJsonPath('restaurant.availability.accepts_orders', true);
});
