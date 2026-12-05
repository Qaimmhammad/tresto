<?php

use App\Enums\SubscriptionType;
use App\Models\Branch;
use App\Models\BranchDeliveryArea;
use App\Models\Category;
use App\Models\DeliveryArea;
use App\Models\Meal;
use App\Models\Order;
use App\Models\Restaurant;
use App\Models\User;
use Database\Seeders\DeliveryAreaSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

/**
 * Test areas:
 *   الحلة → الجمعية, نادر ١, حي الحسين
 *   المسيب → حي الحسين, السكك
 */
beforeEach(function () {
    $this->hilla = DeliveryArea::create(['name' => 'الحلة', 'sort_order' => 1]);
    $this->jamiya = DeliveryArea::create(['parent_id' => $this->hilla->id, 'name' => 'الجمعية', 'sort_order' => 1]);
    $this->nader = DeliveryArea::create(['parent_id' => $this->hilla->id, 'name' => 'نادر ١', 'sort_order' => 2]);
    $this->hillaHussein = DeliveryArea::create(['parent_id' => $this->hilla->id, 'name' => 'حي الحسين', 'sort_order' => 3]);
    $this->musayyib = DeliveryArea::create(['name' => 'المسيب', 'sort_order' => 2]);
    $this->musayyibHussein = DeliveryArea::create(['parent_id' => $this->musayyib->id, 'name' => 'حي الحسين', 'sort_order' => 1]);
    $this->sikak = DeliveryArea::create(['parent_id' => $this->musayyib->id, 'name' => 'السكك', 'sort_order' => 2]);

    $this->restaurant = Restaurant::create(['name' => 'Delivery Resto', 'slug' => 'del-'.Str::lower(Str::random(6))]);
    $this->restaurant->changeSubscriptionType(SubscriptionType::Pro);
    $this->branch = Branch::create(['name' => 'Main', 'address' => 'Street', 'restaurant_id' => $this->restaurant->id]);
    $category = Category::create(['name' => 'Food', 'restaurant_id' => $this->restaurant->id]);
    $this->meal = Meal::create([
        'restaurant_id' => $this->restaurant->id,
        'category_id' => $category->id,
        'name' => 'Burger',
        'price' => 5000,
    ]);
    $this->admin = User::create([
        'name' => 'Admin',
        'user_name' => Str::random(10),
        'password' => 'password',
        'restaurant_id' => $this->restaurant->id,
        'role' => 'admin',
    ]);
});

function setArea(Branch $branch, DeliveryArea $area, bool $enabled, ?int $fee = null): void
{
    BranchDeliveryArea::create([
        'branch_id' => $branch->id,
        'delivery_area_id' => $area->id,
        'is_enabled' => $enabled,
        'delivery_fee' => $fee,
    ]);
}

function placeAreaOrder(Branch $branch, ?DeliveryArea $area)
{
    return test()->postJson('/api/branches/orders/'.$branch->id, [
        'order_type' => 'delivery',
        'customer_name' => 'Ali',
        'customer_phone_number' => '07701234567',
        'address' => 'Near the big mosque',
        'delivery_area_id' => $area?->id,
        'items' => [['meal_id' => test()->meal->id, 'quantity' => 2]],
    ]);
}

/** The customer list as [district => [neighborhood => fee]]. */
function customerFees(Branch $branch): array
{
    return collect(test()->getJson("/api/branches/{$branch->id}/delivery-areas")->assertOk()->json('data'))
        ->mapWithKeys(fn (array $district) => [
            $district['name'] => collect($district['neighborhoods'])->pluck('delivery_fee', 'name')->all(),
        ])
        ->all();
}

it('seeds the JSON areas in order and can run again without duplicates', function () {
    BranchDeliveryArea::query()->delete();
    DeliveryArea::query()->whereNotNull('parent_id')->delete();
    DeliveryArea::query()->delete();

    $this->seed(DeliveryAreaSeeder::class);
    $this->seed(DeliveryAreaSeeder::class);

    expect(DeliveryArea::whereNull('parent_id')->count())->toBe(19)
        ->and(DeliveryArea::count())->toBe(19 + 199);

    $hilla = DeliveryArea::districts()->first();
    expect($hilla->name)->toBe('الحلة')
        ->and($hilla->children)->toHaveCount(45)
        ->and($hilla->children->first()->name)->toBe('الجمعية')
        ->and($hilla->children->last()->name)->toBe('شارع أبو القاسم')
        ->and(DeliveryArea::districts()->get()->last()->name)->toBe('جرف الصخر (جرف النصر)');
});

it('gives every neighborhood the district price', function () {
    setArea($this->branch, $this->hilla, true, 3000);

    expect(customerFees($this->branch))->toBe([
        'الحلة' => ['الجمعية' => 3000, 'نادر ١' => 3000, 'حي الحسين' => 3000],
    ]);
});

it('lets a neighborhood have its own price or be turned off', function () {
    setArea($this->branch, $this->hilla, true, 3000);
    setArea($this->branch, $this->nader, true, 4000);
    setArea($this->branch, $this->hillaHussein, false);
    setArea($this->branch, $this->sikak, true, 6000);

    expect(customerFees($this->branch))->toBe([
        'الحلة' => ['الجمعية' => 3000, 'نادر ١' => 4000],
        'المسيب' => ['السكك' => 6000],
    ]);
});

it('returns nothing for a branch without delivery settings', function () {
    expect(customerFees($this->branch))->toBe([]);
});

it('charges the inherited fee and stores the district with the neighborhood name', function () {
    setArea($this->branch, $this->hilla, true, 2500);

    placeAreaOrder($this->branch, $this->jamiya)->assertCreated();

    $order = Order::latest()->first();
    expect($order->delivery_fee)->toBe(2500)
        ->and($order->delivery_area_id)->toBe($this->jamiya->id)
        ->and($order->delivery_area_name)->toBe('الحلة - الجمعية')
        ->and((int) $order->total_price)->toBe(10000 + 2500);
});

it('refuses a district, a switched-off neighborhood and an area that is not covered', function () {
    setArea($this->branch, $this->hilla, true, 3000);
    setArea($this->branch, $this->hillaHussein, false);

    placeAreaOrder($this->branch, $this->hilla)
        ->assertUnprocessable()
        ->assertJsonPath('errors.delivery_area_id.0', 'Please choose a neighborhood.');

    placeAreaOrder($this->branch, $this->hillaHussein)
        ->assertUnprocessable()
        ->assertJsonPath('errors.delivery_area_id.0', 'This branch does not deliver to the selected area.');

    placeAreaOrder($this->branch, $this->musayyibHussein)->assertUnprocessable();
});

it('keeps old orders when the platform deletes their area', function () {
    setArea($this->branch, $this->hilla, true, 1000);
    placeAreaOrder($this->branch, $this->jamiya)->assertCreated();

    $this->hilla->delete();

    $order = Order::latest()->first();
    expect($order->delivery_area_id)->toBeNull()
        ->and($order->delivery_area_name)->toBe('الحلة - الجمعية')
        ->and($order->delivery_fee)->toBe(1000)
        ->and(DeliveryArea::whereKey($this->jamiya->id)->exists())->toBeFalse();
});

it('shows the admin every area with the branch settings', function () {
    setArea($this->branch, $this->hilla, true, 3000);
    setArea($this->branch, $this->nader, false);
    Sanctum::actingAs($this->admin);

    $data = $this->getJson("/api/branches/{$this->branch->id}/delivery-settings")->assertOk()->json('data');

    expect($data)->toHaveCount(2)
        ->and($data[0]['name'])->toBe('الحلة')
        ->and($data[0]['setting'])->toBe(['is_enabled' => true, 'delivery_fee' => 3000])
        ->and($data[0]['neighborhoods'][0]['setting'])->toBeNull()
        ->and($data[0]['neighborhoods'][1]['setting'])->toBe(['is_enabled' => false, 'delivery_fee' => null])
        ->and($data[1]['setting'])->toBeNull();
});

it('replaces all of the branch settings in one save', function () {
    setArea($this->branch, $this->musayyib, true, 9000);
    Sanctum::actingAs($this->admin);

    $this->putJson("/api/branches/{$this->branch->id}/delivery-settings", [
        'areas' => [
            ['delivery_area_id' => $this->hilla->id, 'is_enabled' => true, 'delivery_fee' => 3000],
            ['delivery_area_id' => $this->nader->id, 'is_enabled' => true, 'delivery_fee' => 4000],
            ['delivery_area_id' => $this->hillaHussein->id, 'is_enabled' => false, 'delivery_fee' => null],
            // A switched-off district is simply not stored.
            ['delivery_area_id' => $this->musayyib->id, 'is_enabled' => false, 'delivery_fee' => null],
        ],
    ])->assertOk();

    expect(customerFees($this->branch))->toBe([
        'الحلة' => ['الجمعية' => 3000, 'نادر ١' => 4000],
    ])->and(BranchDeliveryArea::where('branch_id', $this->branch->id)->count())->toBe(3);

    $this->putJson("/api/branches/{$this->branch->id}/delivery-settings", ['areas' => []])->assertOk();
    expect(customerFees($this->branch))->toBe([]);
});

it('requires a valid fee for every enabled area', function (array $row) {
    Sanctum::actingAs($this->admin);

    $this->putJson("/api/branches/{$this->branch->id}/delivery-settings", [
        'areas' => [['delivery_area_id' => $this->hilla->id, 'is_enabled' => true, ...$row]],
    ])->assertUnprocessable();
})->with([
    'missing' => [['delivery_fee' => null]],
    'negative' => [['delivery_fee' => -1]],
    'too high' => [['delivery_fee' => 1_000_001]],
]);

it('allows only the restaurant admin to change a branch\'s areas', function () {
    $other = Restaurant::create(['name' => 'Other', 'slug' => 'other-'.Str::lower(Str::random(6))]);
    $users = [
        User::create(['name' => 'Manager', 'user_name' => Str::random(10), 'password' => 'password', 'restaurant_id' => $this->restaurant->id, 'branch_id' => $this->branch->id, 'role' => 'branch_manager']),
        User::create(['name' => 'Other admin', 'user_name' => Str::random(10), 'password' => 'password', 'restaurant_id' => $other->id, 'role' => 'admin']),
    ];

    foreach ($users as $user) {
        Sanctum::actingAs($user);

        $this->getJson("/api/branches/{$this->branch->id}/delivery-settings")->assertForbidden();
        $this->putJson("/api/branches/{$this->branch->id}/delivery-settings", [
            'areas' => [['delivery_area_id' => $this->hilla->id, 'is_enabled' => true, 'delivery_fee' => 1]],
        ])->assertForbidden();
    }

    expect(BranchDeliveryArea::count())->toBe(0);
});

it('lets a free-plan admin set delivery areas', function () {
    $this->restaurant->changeSubscriptionType(SubscriptionType::Free);
    Sanctum::actingAs($this->admin);

    $this->putJson("/api/branches/{$this->branch->id}/delivery-settings", [
        'areas' => [['delivery_area_id' => $this->hilla->id, 'is_enabled' => true, 'delivery_fee' => 0]],
    ])->assertOk();
});
