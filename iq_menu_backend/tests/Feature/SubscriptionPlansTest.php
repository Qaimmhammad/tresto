<?php

use App\Enums\BusinessType;
use App\Enums\PlanResource;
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
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->restaurant = Restaurant::create(['name' => 'Plan Place', 'slug' => 'plan-place']);
    $this->restaurant->settings()->create(['logo_url' => '', 'title' => 'Plan Place', 'primary_color' => '#B42318']);
    $this->owner = User::create([
        'name' => 'Owner', 'user_name' => 'owner_plan', 'password' => 'password',
        'restaurant_id' => $this->restaurant->id, 'role' => 'admin',
    ]);
});

function planBranch(Restaurant $restaurant): Branch
{
    return Branch::create(['name' => 'Branch '.uniqid(), 'address' => 'Street', 'restaurant_id' => $restaurant->id]);
}

function planCategory(Restaurant $restaurant): Category
{
    return Category::create(['name' => 'Food', 'restaurant_id' => $restaurant->id]);
}

function planMeals(Restaurant $restaurant, Category $category, int $count): void
{
    foreach (range(1, $count) as $index) {
        Meal::create([
            'restaurant_id' => $restaurant->id, 'category_id' => $category->id,
            'name' => "Meal {$index}", 'price' => 1000,
        ]);
    }
}

function planPlatformToken(): string
{
    $admin = User::create([
        'name' => 'Root', 'user_name' => 'root_plan', 'password' => Hash::make('secret-pass'),
        'role' => User::ROLE_PLATFORM_ADMIN, 'restaurant_id' => null,
    ]);

    return $admin->createToken('platform-admin', [User::PLATFORM_ADMIN_TOKEN_ABILITY], now()->addHour())->plainTextToken;
}

/*
|--------------------------------------------------------------------------
| Plan definitions
|--------------------------------------------------------------------------
*/

it('defines the plan limits in one place', function () {
    expect(SubscriptionType::values())->toBe(['free', 'basic', 'pro'])
        ->and(SubscriptionType::Free->limit(PlanResource::Meals))->toBe(0)
        ->and(SubscriptionType::Basic->limit(PlanResource::Meals))->toBe(30)
        ->and(SubscriptionType::Pro->limit(PlanResource::Meals))->toBeNull()
        ->and(SubscriptionType::Free->limit(PlanResource::Branches))->toBe(0)
        ->and(SubscriptionType::Basic->limit(PlanResource::Branches))->toBe(1)
        ->and(SubscriptionType::Pro->limit(PlanResource::Branches))->toBe(3)
        ->and(SubscriptionType::Basic->allowsTables())->toBeFalse()
        ->and(SubscriptionType::Pro->allowsTables())->toBeTrue()
        ->and(SubscriptionType::Free->allowsManagement())->toBeFalse();
});

it('exposes plan features and allowed order types on the restaurant', function () {
    Sanctum::actingAs($this->owner);

    $this->getJson('/api/user')
        ->assertOk()
        ->assertJsonPath('restaurant.plan_features.allows_management', false)
        ->assertJsonPath('restaurant.plan_features.meals_limit', 0)
        ->assertJsonPath('restaurant.allowed_order_types', ['pickup', 'delivery'])
        ->assertJsonPath('plan_usage.meals', 0);
});

/*
|--------------------------------------------------------------------------
| Free plan: read-only
|--------------------------------------------------------------------------
*/

it('blocks every write on the free plan', function () {
    Sanctum::actingAs($this->owner);
    $category = planCategory($this->restaurant);

    $this->postJson('/api/categories', ['name' => 'Drinks'])
        ->assertForbidden()->assertJsonPath('code', 'subscription_required');
    $this->putJson("/api/categories/{$category->id}", ['name' => 'X'])
        ->assertForbidden()->assertJsonPath('code', 'subscription_required');
    $this->deleteJson("/api/categories/{$category->id}")
        ->assertForbidden()->assertJsonPath('code', 'subscription_required');
    $this->postJson('/api/meals', ['category_id' => $category->id, 'name' => 'Burger', 'price' => 1000])
        ->assertForbidden()->assertJsonPath('code', 'subscription_required');
    $this->postJson('/api/branches', ['name' => 'Main', 'address' => 'Street'])
        ->assertForbidden()->assertJsonPath('code', 'subscription_required');
    $this->postJson('/api/discounts', ['name' => 'Sale', 'type' => 'percentage', 'value' => 10])
        ->assertForbidden()->assertJsonPath('code', 'subscription_required');
    $this->putJson("/api/restaurant/{$this->restaurant->id}", ['name' => 'Renamed Place'])
        ->assertForbidden()->assertJsonPath('code', 'subscription_required');
    $this->postJson('/api/users', ['name' => 'Emp', 'user_name' => 'emp_x', 'password' => 'password', 'role' => 'admin'])
        ->assertForbidden()->assertJsonPath('code', 'subscription_required');

    expect(Category::count())->toBe(1)->and($this->restaurant->fresh()->name)->toBe('Plan Place');
});

it('still allows reading, the open/close switch, order handling and logout on the free plan', function () {
    $branch = planBranch($this->restaurant);
    $order = Order::create([
        'restaurant_id' => $this->restaurant->id, 'branch_id' => $branch->id, 'customer_name' => 'Ali',
        'order_type' => 'pickup', 'status' => 'pending', 'total_price' => 1000,
    ]);

    Sanctum::actingAs($this->owner);

    $this->getJson('/api/categories')->assertOk();
    $this->getJson('/api/dashboard/summary')->assertOk();
    $this->patchJson('/api/restaurant/availability', ['is_manually_closed' => true])->assertOk();
    $this->patchJson("/api/orders/{$order->id}", ['status' => 'accepted'])->assertOk();

    $token = $this->owner->createToken('dashboard')->plainTextToken;
    $this->withToken($token)->postJson('/api/logout')->assertOk();
});

it('lets customers register and order without being affected by the free guard', function () {
    $branch = planBranch($this->restaurant);
    planMeals($this->restaurant, planCategory($this->restaurant), 1);

    $this->postJson("/api/branches/orders/{$branch->id}", [
        'order_type' => 'pickup', 'customer_name' => 'Ali', 'customer_phone_number' => '07701234567',
        'items' => [['meal_id' => Meal::first()->id, 'quantity' => 1]],
    ])->assertCreated();
});

/*
|--------------------------------------------------------------------------
| Basic and pro limits
|--------------------------------------------------------------------------
*/

it('limits meals to 30 on the basic plan', function () {
    $this->restaurant->changeSubscriptionType(SubscriptionType::Basic);
    $category = planCategory($this->restaurant);
    planMeals($this->restaurant, $category, 29);
    Sanctum::actingAs($this->owner);

    $this->postJson('/api/meals', ['category_id' => $category->id, 'name' => 'Meal 30', 'price' => 1000])
        ->assertCreated();

    $this->postJson('/api/meals', ['category_id' => $category->id, 'name' => 'Meal 31', 'price' => 1000])
        ->assertForbidden()
        ->assertJsonPath('code', 'plan_limit_reached')
        ->assertJsonPath('resource', 'meals')
        ->assertJsonPath('limit', 30);

    expect(Meal::count())->toBe(30);
});

it('allows unlimited meals on the pro plan', function () {
    $this->restaurant->changeSubscriptionType(SubscriptionType::Pro);
    $category = planCategory($this->restaurant);
    planMeals($this->restaurant, $category, 40);
    Sanctum::actingAs($this->owner);

    $this->postJson('/api/meals', ['category_id' => $category->id, 'name' => 'Meal 41', 'price' => 1000])
        ->assertCreated();
});

it('limits branches to 1 on basic and 3 on pro', function () {
    $this->restaurant->changeSubscriptionType(SubscriptionType::Basic);
    Sanctum::actingAs($this->owner);

    $this->postJson('/api/branches', ['name' => 'One', 'address' => 'Street'])->assertCreated();
    $this->postJson('/api/branches', ['name' => 'Two', 'address' => 'Street'])
        ->assertForbidden()
        ->assertJsonPath('code', 'plan_limit_reached')
        ->assertJsonPath('resource', 'branches');

    $this->restaurant->changeSubscriptionType(SubscriptionType::Pro);

    $this->postJson('/api/branches', ['name' => 'Two', 'address' => 'Street'])->assertCreated();
    $this->postJson('/api/branches', ['name' => 'Three', 'address' => 'Street'])->assertCreated();
    $this->postJson('/api/branches', ['name' => 'Four', 'address' => 'Street'])
        ->assertForbidden()
        ->assertJsonPath('limit', 3);
});

it('refuses table routes and QR dine-in orders on the basic plan', function () {
    $this->restaurant->changeSubscriptionType(SubscriptionType::Basic);
    $branch = planBranch($this->restaurant);
    planMeals($this->restaurant, planCategory($this->restaurant), 1);
    $table = Table::create(['branch_id' => $branch->id, 'table_number' => '1', 'qr_code' => 'https://eatro.org/t/x']);
    Sanctum::actingAs($this->owner);

    $this->getJson('/api/dashboard/tables')
        ->assertForbidden()->assertJsonPath('code', 'plan_feature_unavailable');
    $this->postJson("/api/branches/{$branch->id}/tables", ['table_number' => '2'])
        ->assertForbidden()->assertJsonPath('code', 'plan_feature_unavailable');
    $this->postJson('/api/tables/bulk', ['count' => 5])
        ->assertForbidden()->assertJsonPath('code', 'plan_feature_unavailable');

    $this->postJson("/api/t/{$table->id}/orders", [
        'customer_name' => 'Ali', 'items' => [['meal_id' => Meal::first()->id, 'quantity' => 1]],
    ])->assertUnprocessable()->assertJsonValidationErrors('order_type');
});

it('keeps existing data after a downgrade but blocks creating more', function () {
    $this->restaurant->changeSubscriptionType(SubscriptionType::Pro);
    $category = planCategory($this->restaurant);
    planMeals($this->restaurant, $category, 35);
    planBranch($this->restaurant);
    planBranch($this->restaurant);

    $this->restaurant->changeSubscriptionType(SubscriptionType::Basic);
    Sanctum::actingAs($this->owner);

    expect(Meal::count())->toBe(35)->and(Branch::count())->toBe(2);

    $this->getJson('/api/meals/all')->assertOk();
    $this->postJson('/api/meals', ['category_id' => $category->id, 'name' => 'More', 'price' => 1000])
        ->assertForbidden()->assertJsonPath('code', 'plan_limit_reached');
    $this->postJson('/api/branches', ['name' => 'Third', 'address' => 'Street'])
        ->assertForbidden()->assertJsonPath('code', 'plan_limit_reached');
});

/*
|--------------------------------------------------------------------------
| Order types
|--------------------------------------------------------------------------
*/

it('only accepts delivery orders for cloud kitchens', function () {
    $this->restaurant->update(['business_type' => BusinessType::CloudKitchen]);
    $this->restaurant->changeSubscriptionType(SubscriptionType::Pro);
    $branch = planBranch($this->restaurant);
    planMeals($this->restaurant, planCategory($this->restaurant), 1);
    $table = Table::create(['branch_id' => $branch->id, 'table_number' => '1', 'qr_code' => 'https://eatro.org/t/y']);
    $items = [['meal_id' => Meal::first()->id, 'quantity' => 1]];

    expect($this->restaurant->fresh()->acceptedOrderTypes())->toBe(['delivery']);

    $this->postJson("/api/branches/orders/{$branch->id}", ['order_type' => 'pickup', 'customer_name' => 'Ali', 'customer_phone_number' => '07701234567', 'items' => $items])
        ->assertUnprocessable()->assertJsonValidationErrors('order_type');

    $this->postJson("/api/t/{$table->id}/orders", ['customer_name' => 'Ali', 'items' => $items])
        ->assertUnprocessable()->assertJsonValidationErrors('order_type');

    $this->postJson("/api/branches/orders/{$branch->id}", [
        'order_type' => 'delivery', 'customer_name' => 'Ali', 'address' => 'Baghdad',
        'delivery_area_id' => deliverableAreaId($branch),
        'customer_phone_number' => '07700000000', 'items' => $items,
    ])->assertCreated();
});

it('combines business type and plan into the allowed order types', function () {
    $this->restaurant->changeSubscriptionType(SubscriptionType::Pro);
    expect($this->restaurant->acceptedOrderTypes())->toBe(['pickup', 'delivery', 'dine_in']);

    $this->restaurant->changeSubscriptionType(SubscriptionType::Basic);
    expect($this->restaurant->acceptedOrderTypes())->toBe(['pickup', 'delivery']);
});

/*
|--------------------------------------------------------------------------
| Platform subscription endpoint
|--------------------------------------------------------------------------
*/

it('lets platform admins change the plan, logs it and keeps status and open/close state', function () {
    $this->restaurant->changeStatus(RestaurantStatus::Suspended);
    $this->restaurant->setManuallyClosed(true);
    Log::spy();

    $this->withToken(planPlatformToken())
        ->patchJson("/api/platform-admin/restaurants/{$this->restaurant->id}/subscription", ['subscription_type' => 'pro'])
        ->assertOk()
        ->assertJsonPath('data.restaurant.subscription_type', 'pro')
        ->assertJsonPath('data.restaurant.plan_features.allows_tables', true)
        ->assertJsonPath('data.plan_usage.meals', 0);

    $restaurant = $this->restaurant->fresh();

    expect($restaurant->subscription_type)->toBe(SubscriptionType::Pro)
        ->and($restaurant->status)->toBe(RestaurantStatus::Suspended)
        ->and($restaurant->is_manually_closed)->toBeTrue();

    Log::shouldHaveReceived('info')->withArgs(fn (string $message, array $context) => $message === 'Restaurant subscription changed.'
        && $context['restaurant_id'] === $this->restaurant->id
        && $context['previous_plan'] === 'free'
        && $context['new_plan'] === 'pro'
        && $context['changed_by_user_name'] === 'root_plan'
        && isset($context['changed_at']))->once();
});

it('applies the new plan immediately', function () {
    Sanctum::actingAs($this->owner);
    $this->postJson('/api/branches', ['name' => 'Main', 'address' => 'Street'])->assertForbidden();

    $this->restaurant->changeSubscriptionType(SubscriptionType::Basic);

    // A real request loads the user fresh; reuse of the in-memory test user would keep its cached restaurant.
    Sanctum::actingAs($this->owner->fresh());

    $this->postJson('/api/branches', ['name' => 'Main', 'address' => 'Street'])->assertCreated();
});

it('validates the plan and rejects removed or unknown values', function (string $plan) {
    $this->withToken(planPlatformToken())
        ->patchJson("/api/platform-admin/restaurants/{$this->restaurant->id}/subscription", ['subscription_type' => $plan])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('subscription_type');
})->with(['ultimate', 'gold', '']);

it('does not let restaurant admins use the subscription endpoint', function () {
    $token = $this->owner->createToken('dashboard')->plainTextToken;

    $this->withToken($token)
        ->patchJson("/api/platform-admin/restaurants/{$this->restaurant->id}/subscription", ['subscription_type' => 'pro'])
        ->assertForbidden();

    expect($this->restaurant->fresh()->subscription_type)->toBe(SubscriptionType::Free);
});
