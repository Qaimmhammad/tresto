<?php

use App\Enums\SubscriptionType;
use App\Models\Branch;
use App\Models\Category;
use App\Models\Meal;
use App\Models\Restaurant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Testing\TestResponse;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

function deliveryTestUser(Restaurant $restaurant, string $role, ?Branch $branch = null): User
{
    return User::create([
        'name' => ucfirst($role),
        'user_name' => Str::random(10),
        'password' => 'password',
        'restaurant_id' => $restaurant->id,
        'branch_id' => $branch?->id,
        'role' => $role,
    ]);
}

beforeEach(function () {
    $this->restaurant = Restaurant::create(['name' => 'Multi Branch', 'slug' => 'multi-'.Str::lower(Str::random(6))]);
    $this->restaurant->changeSubscriptionType(SubscriptionType::Pro);

    $this->first = Branch::create(['name' => 'First', 'address' => 'Street 1', 'restaurant_id' => $this->restaurant->id]);
    $this->second = Branch::create(['name' => 'Second', 'address' => 'Street 2', 'restaurant_id' => $this->restaurant->id]);

    $category = Category::create(['name' => 'Food', 'restaurant_id' => $this->restaurant->id]);
    $this->meal = Meal::create([
        'restaurant_id' => $this->restaurant->id,
        'category_id' => $category->id,
        'name' => 'Burger',
        'price' => 5000,
    ]);

    $this->admin = deliveryTestUser($this->restaurant, 'admin');
});

/** Order types of each branch, as the public branch list returns them. */
function branchDeliveryTestOrderTypes(): array
{
    return collect(test()->getJson('/api/restaurants/'.test()->restaurant->slug.'/branches')->assertOk()->json())
        ->mapWithKeys(fn (array $branch) => [$branch['name'] => [$branch['delivery_available'], $branch['allowed_order_types']]])
        ->all();
}

function branchDeliveryTestRestaurant(): array
{
    return test()->getJson('/api/restaurant/slug?slug='.test()->restaurant->slug)->assertOk()->json('restaurant');
}

function placeBranchDeliveryTestOrder(Branch $branch, string $orderType): TestResponse
{
    $payload = [
        'order_type' => $orderType,
        'customer_name' => 'Ali',
        'items' => [['meal_id' => test()->meal->id, 'quantity' => 1]],
    ];

    if ($orderType === 'delivery') {
        $payload += [
            'customer_phone_number' => '07701234567',
            'address' => 'Street 9',
            'delivery_area_id' => deliverableAreaId($branch),
        ];
    }

    return test()->postJson("/api/branches/orders/{$branch->id}", $payload);
}

it('keeps delivery on for existing and new branches by default', function () {
    expect($this->first->fresh()->delivery_available)->toBeTrue()
        ->and($this->second->fresh()->delivery_available)->toBeTrue();

    expect(branchDeliveryTestOrderTypes())->toBe([
        'First' => [true, ['pickup', 'delivery', 'dine_in']],
        'Second' => [true, ['pickup', 'delivery', 'dine_in']],
    ]);
});

it('lets the admin switch delivery off for one branch only', function () {
    Sanctum::actingAs($this->admin);

    $this->patchJson("/api/branches/{$this->first->id}/delivery-availability", ['delivery_available' => false])
        ->assertOk()
        ->assertExactJson(['data' => ['id' => $this->first->id, 'delivery_available' => false]]);

    expect(branchDeliveryTestOrderTypes())->toBe([
        'First' => [false, ['pickup', 'dine_in']],
        'Second' => [true, ['pickup', 'delivery', 'dine_in']],
    ]);

    // Another branch still delivers, so the restaurant as a whole still offers delivery.
    expect(branchDeliveryTestRestaurant())
        ->allowed_order_types->toBe(['pickup', 'delivery', 'dine_in'])
        ->delivery_paused->toBeFalse();
});

it('lets the admin switch delivery off and on for all branches at once', function () {
    Sanctum::actingAs($this->admin);

    $this->patchJson('/api/branches/delivery-availability', ['delivery_available' => false])
        ->assertOk()
        ->assertJsonCount(2, 'data');

    expect(branchDeliveryTestOrderTypes())->toBe([
        'First' => [false, ['pickup', 'dine_in']],
        'Second' => [false, ['pickup', 'dine_in']],
    ]);
    expect(branchDeliveryTestRestaurant())
        ->allowed_order_types->toBe(['pickup', 'dine_in'])
        ->delivery_paused->toBeTrue();

    $this->patchJson('/api/branches/delivery-availability', ['delivery_available' => true])->assertOk();

    expect(branchDeliveryTestRestaurant())
        ->allowed_order_types->toBe(['pickup', 'delivery', 'dine_in'])
        ->delivery_paused->toBeFalse();
});

it('only switches the admin\'s own restaurant when switching all branches', function () {
    $other = Restaurant::create(['name' => 'Other', 'slug' => 'other-'.Str::lower(Str::random(6))]);
    $otherBranch = Branch::create(['name' => 'Other branch', 'address' => 'Street 3', 'restaurant_id' => $other->id]);

    Sanctum::actingAs($this->admin);
    $this->patchJson('/api/branches/delivery-availability', ['delivery_available' => false])->assertOk();

    expect($otherBranch->fresh()->delivery_available)->toBeTrue();
});

it('refuses delivery orders at a branch with delivery off, but keeps pickup and the other branch', function () {
    $this->first->update(['delivery_available' => false]);

    placeBranchDeliveryTestOrder($this->first, 'delivery')
        ->assertUnprocessable()
        ->assertJsonPath('errors.order_type.0', 'Delivery is not available at this branch at the moment.');

    placeBranchDeliveryTestOrder($this->first, 'pickup')->assertCreated();
    placeBranchDeliveryTestOrder($this->second, 'delivery')->assertCreated();
});

it('reports delivery as paused only when the restaurant has branches and all have it off', function () {
    $noBranches = Restaurant::create(['name' => 'No branches', 'slug' => 'empty-'.Str::lower(Str::random(6))]);
    expect($noBranches->fresh()->isDeliveryPaused())->toBeFalse();

    $this->first->update(['delivery_available' => false]);
    expect($this->restaurant->fresh()->isDeliveryPaused())->toBeFalse();

    $this->second->update(['delivery_available' => false]);
    expect($this->restaurant->fresh()->isDeliveryPaused())->toBeTrue();
});

it('preloads the delivery state for restaurant lists', function () {
    Branch::where('restaurant_id', $this->restaurant->id)->update(['delivery_available' => false]);

    $restaurant = Restaurant::whereKey($this->restaurant->id)->withDeliveryState()->first();

    DB::enableQueryLog();
    expect($restaurant->isDeliveryPaused())->toBeTrue()
        ->and($restaurant->availableOrderTypes())->toBe(['pickup', 'dine_in'])
        ->and(DB::getQueryLog())->toBeEmpty();
});

it('allows only the restaurant admin to switch delivery', function (string $role) {
    $user = deliveryTestUser($this->restaurant, $role, $this->first);
    Sanctum::actingAs($user);

    $this->patchJson("/api/branches/{$this->first->id}/delivery-availability", ['delivery_available' => false])->assertForbidden();
    $this->patchJson('/api/branches/delivery-availability', ['delivery_available' => false])->assertForbidden();

    expect($this->first->fresh()->delivery_available)->toBeTrue();
})->with(['branch_manager', 'employee']);

it('refuses another restaurant\'s admin', function () {
    $other = Restaurant::create(['name' => 'Other', 'slug' => 'other-'.Str::lower(Str::random(6))]);
    Sanctum::actingAs(deliveryTestUser($other, 'admin'));

    $this->patchJson("/api/branches/{$this->first->id}/delivery-availability", ['delivery_available' => false])->assertForbidden();

    expect($this->first->fresh()->delivery_available)->toBeTrue();
});

it('works on the free plan, like the open/close switch', function () {
    $this->restaurant->changeSubscriptionType(SubscriptionType::Free);
    Sanctum::actingAs($this->admin);

    $this->patchJson("/api/branches/{$this->first->id}/delivery-availability", ['delivery_available' => false])->assertOk();
    $this->patchJson('/api/branches/delivery-availability', ['delivery_available' => true])->assertOk();
});

it('requires a boolean', function (array $payload) {
    Sanctum::actingAs($this->admin);

    $this->patchJson("/api/branches/{$this->first->id}/delivery-availability", $payload)
        ->assertUnprocessable()
        ->assertJsonValidationErrors('delivery_available');
})->with([
    'missing' => [[]],
    'not a boolean' => [['delivery_available' => 'sometimes']],
]);
