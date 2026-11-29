<?php

use App\Enums\SubscriptionType;
use App\Models\Branch;
use App\Models\BranchDeliveryArea;
use App\Models\Category;
use App\Models\DeliveryArea;
use App\Models\Meal;
use App\Models\Order;
use App\Models\PromoCode;
use App\Models\Restaurant;
use App\Models\Table;
use App\Models\User;
use App\Services\DeliveryAreaImporter;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

/**
 * Small test catalog:
 *   بابل (governorate)
 *   └─ قضاء الحلة (district)
 *      ├─ مركز قضاء الحلة (subdistrict)
 *      │  ├─ الجزيرة (neighborhood)
 *      │  ├─ حي ب (neighborhood)
 *      │  ├─ حي ج (neighborhood)
 *      │  └─ حي معلق (neighborhood, pending → hidden)
 *      └─ ناحية أبي غرق (subdistrict)
 */
function deliveryArea(string $slug, ?DeliveryArea $parent, string $type, array $extra = []): DeliveryArea
{
    return DeliveryArea::create([
        'slug' => $slug,
        'parent_id' => $parent?->id,
        'type' => $type,
        'name_ar' => $extra['name_ar'] ?? $slug,
        'verification_status' => 'verified',
        ...$extra,
    ]);
}

beforeEach(function () {
    $this->babylon = deliveryArea('iq-babylon', null, 'governorate', ['name_ar' => 'بابل']);
    $this->hillaDistrict = deliveryArea('hilla', $this->babylon, 'district', ['name_ar' => 'قضاء الحلة']);
    $this->hillaCenter = deliveryArea('hilla-centre', $this->hillaDistrict, 'subdistrict', ['name_ar' => 'مركز قضاء الحلة']);
    $this->jazeera = deliveryArea('jazeera', $this->hillaCenter, 'neighborhood', ['name_ar' => 'الجزيرة', 'name_en' => 'Al Jazeera']);
    $this->neighborhoodB = deliveryArea('hayy-b', $this->hillaCenter, 'neighborhood', ['name_ar' => 'حي ب']);
    $this->neighborhoodC = deliveryArea('hayy-c', $this->hillaCenter, 'neighborhood', ['name_ar' => 'حي ج']);
    $this->pendingNeighborhood = deliveryArea('hayy-pending', $this->hillaCenter, 'neighborhood', ['name_ar' => 'حي معلق', 'verification_status' => 'pending']);
    $this->abuGharaq = deliveryArea('abu-gharaq', $this->hillaDistrict, 'subdistrict', ['name_ar' => 'ناحية أبي غرق']);

    $this->restaurant = Restaurant::create(['name' => 'Delivery Resto', 'slug' => 'del-'.Str::lower(Str::random(6))]);
    $this->restaurant->changeSubscriptionType(SubscriptionType::Pro);
    $this->branch = Branch::create(['name' => 'Main', 'address' => 'Street', 'restaurant_id' => $this->restaurant->id]);
    $this->otherBranch = Branch::create(['name' => 'Second', 'address' => 'Street 2', 'restaurant_id' => $this->restaurant->id]);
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

/** Deletes the test catalog leaves-first (parent_id restricts deleting a parent with children). */
function clearCatalog(): void
{
    while (DeliveryArea::count() > 0) {
        DeliveryArea::whereDoesntHave('children')->delete();
    }
}

function configureArea(Branch $branch, DeliveryArea $area, bool $enabled, int $fee = 0): BranchDeliveryArea
{
    return BranchDeliveryArea::updateOrCreate(
        ['branch_id' => $branch->id, 'delivery_area_id' => $area->id],
        ['is_enabled' => $enabled, 'delivery_fee' => $fee],
    );
}

function placeDeliveryOrder(Branch $branch, ?DeliveryArea $area, array $extra = [])
{
    return test()->postJson('/api/branches/orders/'.$branch->id, [
        'order_type' => 'delivery',
        'customer_name' => 'Ali',
        'customer_phone_number' => '07701234567',
        'address' => 'Near the big mosque',
        'delivery_area_id' => $area?->id,
        'items' => [['meal_id' => test()->meal->id, 'quantity' => 2]],
        ...$extra,
    ]);
}

/** Flattens the customer tree into [name_ar => delivery_fee] for selectable leaves. */
function customerLeaves(array $nodes): array
{
    $leaves = [];

    foreach ($nodes as $node) {
        if ($node['children'] === []) {
            $leaves[$node['name_ar']] = $node['delivery_fee'];
        } else {
            $leaves += customerLeaves($node['children']);
        }
    }

    return $leaves;
}

function customerTree(Branch $branch): array
{
    return test()->getJson("/api/branches/{$branch->id}/delivery-areas")->assertOk()->json('data');
}

// ------------------------------------------------------------------ catalog import

it('imports the Babylon catalog with its hierarchy and provenance, and re-imports without duplicates', function () {
    clearCatalog();
    $file = database_path('data/delivery-areas/iq-babylon.php');

    $first = app(DeliveryAreaImporter::class)->importFile($file);
    $total = DeliveryArea::count();

    expect($first['created'])->toBe($total)
        ->and($total)->toBeGreaterThan(20);

    $governorate = DeliveryArea::where('slug', 'iq-babylon')->first();
    $hilla = DeliveryArea::where('slug', 'iq-babylon-hilla')->first();
    $hillaCenter = DeliveryArea::where('slug', 'iq-babylon-hilla-centre')->first();

    expect($governorate->parent_id)->toBeNull()
        ->and($governorate->verification_status)->toBe('verified')
        ->and($hilla->parent_id)->toBe($governorate->id)
        ->and($hillaCenter->parent_id)->toBe($hilla->id)
        ->and($hillaCenter->name_ar)->toBe('مركز قضاء الحلة')
        ->and($hillaCenter->source_reference)->toBe('osm:relation:11053199')
        // Post-2009 changes and OSM neighbourhoods are imported for review only.
        ->and(DeliveryArea::where('slug', 'iq-babylon-kutha')->value('verification_status'))->toBe('pending')
        ->and(DeliveryArea::where('type', 'neighborhood')->where('verification_status', '!=', 'pending')->count())->toBe(0)
        // Persian kaf from OSM is normalized to the Arabic letter.
        ->and(DeliveryArea::where('name_ar', 'like', '%ک%')->count())->toBe(0);

    // A platform admin approves a pending entry and a branch configures an area...
    DeliveryArea::where('slug', 'iq-babylon-kutha')->update(['verification_status' => 'verified', 'name_ar' => 'قضاء كوثى (مصحح)']);
    configureArea($this->branch, $hilla, true, 3000);

    $second = app(DeliveryAreaImporter::class)->importFile($file);

    // ...and re-importing neither duplicates rows, nor overrides the review, nor touches settings.
    expect(DeliveryArea::count())->toBe($total)
        ->and($second['created'])->toBe(0)
        ->and(DeliveryArea::where('slug', 'iq-babylon-kutha')->value('name_ar'))->toBe('قضاء كوثى (مصحح)')
        ->and(BranchDeliveryArea::where('delivery_area_id', $hilla->id)->value('delivery_fee'))->toBe(3000);
});

it('runs the import command', function () {
    clearCatalog();

    $this->artisan('delivery-areas:import')->assertSuccessful();

    expect(DeliveryArea::where('slug', 'iq-babylon-hilla-centre')->exists())->toBeTrue();
});

// ------------------------------------------------------------------ inheritance rules

it('lets every descendant inherit an enabled parent area fee', function () {
    configureArea($this->branch, $this->hillaCenter, true, 2000);

    expect(customerLeaves(customerTree($this->branch)))->toBe([
        'الجزيرة' => 2000,
        'حي ب' => 2000,
        'حي ج' => 2000,
    ]);
});

it('uses a child-specific price override while siblings keep the inherited fee', function () {
    configureArea($this->branch, $this->hillaCenter, true, 2000);
    configureArea($this->branch, $this->jazeera, true, 1500);

    expect(customerLeaves(customerTree($this->branch)))->toBe([
        'الجزيرة' => 1500,
        'حي ب' => 2000,
        'حي ج' => 2000,
    ]);
});

it('blocks a disabled child even when its parent is enabled', function () {
    configureArea($this->branch, $this->hillaCenter, true, 2000);
    configureArea($this->branch, $this->neighborhoodC, false);

    expect(customerLeaves(customerTree($this->branch)))->not->toHaveKey('حي ج');

    placeDeliveryOrder($this->branch, $this->neighborhoodC)
        ->assertUnprocessable()
        ->assertJsonValidationErrors('delivery_area_id');
});

it('blocks all descendants of a disabled parent unless a descendant is explicitly enabled', function () {
    configureArea($this->branch, $this->hillaDistrict, true, 2500);
    configureArea($this->branch, $this->hillaCenter, false);
    configureArea($this->branch, $this->jazeera, true, 1000);

    expect(customerLeaves(customerTree($this->branch)))->toBe([
        'الجزيرة' => 1000,
        'ناحية أبي غرق' => 2500,
    ]);

    placeDeliveryOrder($this->branch, $this->neighborhoodB)->assertUnprocessable();
    placeDeliveryOrder($this->branch, $this->jazeera)->assertCreated();
});

it('rejects delivery to areas without any configuration', function () {
    expect(customerTree($this->branch))->toBe([]);

    placeDeliveryOrder($this->branch, $this->jazeera)
        ->assertUnprocessable()
        ->assertJsonValidationErrors('delivery_area_id');
});

it('keeps coverage and prices independent per branch', function () {
    configureArea($this->branch, $this->hillaCenter, true, 2000);
    configureArea($this->otherBranch, $this->hillaCenter, true, 3500);
    configureArea($this->otherBranch, $this->neighborhoodB, false);

    expect(customerLeaves(customerTree($this->branch)))->toBe(['الجزيرة' => 2000, 'حي ب' => 2000, 'حي ج' => 2000])
        ->and(customerLeaves(customerTree($this->otherBranch)))->toBe(['الجزيرة' => 3500, 'حي ج' => 3500]);

    expect(placeDeliveryOrder($this->otherBranch, $this->jazeera)->assertCreated()->json('data.delivery_fee'))->toBe(3500);
});

// ------------------------------------------------------------------ customer checkout tree

it('shows customers only published, covered areas', function () {
    configureArea($this->branch, $this->hillaDistrict, true, 2000);

    $tree = customerTree($this->branch);

    expect($tree)->toHaveCount(1)
        ->and($tree[0]['name_ar'])->toBe('بابل')
        ->and($tree[0]['delivery_fee'])->toBeNull()
        ->and(customerLeaves($tree))->toBe([
            'الجزيرة' => 2000,
            'حي ب' => 2000,
            'حي ج' => 2000,
            'ناحية أبي غرق' => 2000,
        ]);

    // Inactive entries disappear too.
    $this->abuGharaq->update(['is_active' => false]);

    expect(customerLeaves(customerTree($this->branch)))->not->toHaveKey('ناحية أبي غرق');
});

it('hides areas of governorates that are not enabled for delivery', function () {
    $baghdad = deliveryArea('iq-baghdad', null, 'governorate', ['name_ar' => 'بغداد']);
    $karkh = deliveryArea('karkh', $baghdad, 'district', ['name_ar' => 'الكرخ']);
    configureArea($this->branch, $karkh, true, 1000);

    expect(customerLeaves(customerTree($this->branch)))->toBe([]);

    placeDeliveryOrder($this->branch, $karkh)->assertUnprocessable();
});

// ------------------------------------------------------------------ order pricing

it('calculates the delivery fee and total on the server and stores a snapshot', function () {
    configureArea($this->branch, $this->hillaCenter, true, 2000);
    configureArea($this->branch, $this->jazeera, true, 1500);

    $response = placeDeliveryOrder($this->branch, $this->jazeera)->assertCreated();

    $order = Order::findOrFail($response->json('data.id'));

    expect($order->subtotal)->toBe(10000)
        ->and($order->delivery_fee)->toBe(1500)
        ->and($order->total_price)->toBe(11500)
        ->and($order->delivery_area_id)->toBe($this->jazeera->id)
        ->and($order->delivery_area_name)->toBe('الجزيرة')
        ->and($order->address)->toBe('Near the big mosque');

    $this->getJson("/api/order-tracking/{$order->tracking_token}")
        ->assertOk()
        ->assertJsonPath('data.delivery_fee', 1500)
        ->assertJsonPath('data.delivery_area_name', 'الجزيرة')
        ->assertJsonPath('data.total_price', 11500);
});

it('ignores delivery fees, totals and area names sent by the client', function () {
    configureArea($this->branch, $this->hillaCenter, true, 2000);

    $response = placeDeliveryOrder($this->branch, $this->jazeera, [
        'delivery_fee' => 0,
        'total_price' => 1,
        'delivery_area_name' => 'Somewhere else',
    ])->assertCreated();

    expect($response->json('data.delivery_fee'))->toBe(2000)
        ->and($response->json('data.total_price'))->toBe(12000)
        ->and($response->json('data.delivery_area_name'))->toBe('الجزيرة');
});

it('requires a delivery area for delivery orders', function () {
    configureArea($this->branch, $this->hillaCenter, true, 2000);

    placeDeliveryOrder($this->branch, null)
        ->assertUnprocessable()
        ->assertJsonValidationErrors('delivery_area_id');
});

it('rejects a parent area that has selectable children, so child prices cannot be bypassed', function () {
    configureArea($this->branch, $this->hillaCenter, true, 2000);
    configureArea($this->branch, $this->neighborhoodC, false);

    placeDeliveryOrder($this->branch, $this->hillaCenter)
        ->assertUnprocessable()
        ->assertJsonValidationErrors('delivery_area_id');

    placeDeliveryOrder($this->branch, $this->hillaDistrict)->assertUnprocessable();
});

it('treats an area with only pending children as selectable', function () {
    $this->jazeera->update(['verification_status' => 'pending']);
    $this->neighborhoodB->update(['verification_status' => 'pending']);
    $this->neighborhoodC->update(['verification_status' => 'rejected']);
    configureArea($this->branch, $this->hillaCenter, true, 2000);

    expect(customerLeaves(customerTree($this->branch)))->toHaveKey('مركز قضاء الحلة', 2000);

    placeDeliveryOrder($this->branch, $this->hillaCenter)->assertCreated();
});

it('rejects unverified, rejected, inactive and unknown areas', function () {
    configureArea($this->branch, $this->hillaCenter, true, 2000);

    placeDeliveryOrder($this->branch, $this->pendingNeighborhood)->assertUnprocessable();

    $this->neighborhoodB->update(['verification_status' => 'rejected']);
    placeDeliveryOrder($this->branch, $this->neighborhoodB)->assertUnprocessable();

    $this->neighborhoodC->update(['is_active' => false]);
    placeDeliveryOrder($this->branch, $this->neighborhoodC)->assertUnprocessable();

    // A verified child under an inactive parent is unreachable as well.
    $this->hillaCenter->update(['is_active' => false]);
    placeDeliveryOrder($this->branch, $this->jazeera)->assertUnprocessable();

    placeDeliveryOrder($this->branch, null, ['delivery_area_id' => (string) Str::ulid()])->assertUnprocessable();
    placeDeliveryOrder($this->branch, null, ['delivery_area_id' => 'not-a-ulid'])->assertUnprocessable();
});

it('keeps the historical fee and area name after prices and the catalog change', function () {
    configureArea($this->branch, $this->hillaCenter, true, 2000);
    $orderId = placeDeliveryOrder($this->branch, $this->jazeera)->assertCreated()->json('data.id');

    configureArea($this->branch, $this->hillaCenter, true, 5000);
    $this->jazeera->update(['name_ar' => 'الجزيرة (اسم جديد)']);

    $order = Order::findOrFail($orderId);

    expect($order->delivery_fee)->toBe(2000)
        ->and($order->total_price)->toBe(12000)
        ->and($order->delivery_area_name)->toBe('الجزيرة');
});

it('applies promo codes to the food only and adds the delivery fee afterwards', function () {
    configureArea($this->branch, $this->hillaCenter, true, 2000);
    PromoCode::create([
        'restaurant_id' => $this->restaurant->id,
        'code' => 'TEN',
        'type' => 'percentage',
        'value' => 10,
        'min_order_amount' => 10000,
        'is_active' => true,
    ]);

    $response = placeDeliveryOrder($this->branch, $this->jazeera, ['promo_code' => 'TEN'])->assertCreated();

    expect($response->json('data.promo_discount_amount'))->toBe(1000)
        ->and($response->json('data.delivery_fee'))->toBe(2000)
        ->and($response->json('data.total_price'))->toBe(11000);
});

it('includes the delivery fee in price quotes for a branch area', function () {
    configureArea($this->branch, $this->hillaCenter, true, 2000);
    $items = [['meal_id' => $this->meal->id, 'quantity' => 1]];

    $this->postJson("/api/restaurants/{$this->restaurant->id}/orders/quote", [
        'items' => $items,
        'branch_id' => $this->branch->id,
        'delivery_area_id' => $this->jazeera->id,
    ])->assertOk()
        ->assertJsonPath('data.delivery_fee', 2000)
        ->assertJsonPath('data.total_price', 7000);

    // Without an area the quote is unchanged.
    $this->postJson("/api/restaurants/{$this->restaurant->id}/orders/quote", ['items' => $items])
        ->assertOk()
        ->assertJsonPath('data.delivery_fee', 0)
        ->assertJsonPath('data.total_price', 5000);

    // A branch of another restaurant is refused.
    $foreign = Restaurant::create(['name' => 'Other', 'slug' => 'other-'.Str::lower(Str::random(6))]);
    $foreignBranch = Branch::create(['name' => 'X', 'address' => 'Y', 'restaurant_id' => $foreign->id]);

    $this->postJson("/api/restaurants/{$this->restaurant->id}/orders/quote", [
        'items' => $items,
        'branch_id' => $foreignBranch->id,
        'delivery_area_id' => $this->jazeera->id,
    ])->assertUnprocessable();
});

// ------------------------------------------------------------------ other order types are unaffected

it('leaves pickup orders unaffected', function () {
    $response = $this->postJson('/api/branches/orders/'.$this->branch->id, [
        'order_type' => 'pickup',
        'customer_name' => 'Ali',
        'delivery_area_id' => $this->jazeera->id,
        'items' => [['meal_id' => $this->meal->id, 'quantity' => 1]],
    ])->assertCreated();

    expect($response->json('data.delivery_fee'))->toBe(0)
        ->and($response->json('data.delivery_area_id'))->toBeNull()
        ->and($response->json('data.total_price'))->toBe(5000);
});

it('leaves QR dine-in orders unaffected', function () {
    $table = Table::create(['branch_id' => $this->branch->id, 'table_number' => '3', 'qr_code' => 'https://eatro.org/t/x']);

    $response = $this->postJson("/api/t/{$table->id}/orders", [
        'customer_name' => 'Ali',
        'items' => [['meal_id' => $this->meal->id, 'quantity' => 1]],
    ])->assertCreated();

    expect($response->json('data.order_type'))->toBe('dine_in')
        ->and($response->json('data.delivery_fee'))->toBe(0)
        ->and($response->json('data.total_price'))->toBe(5000);
});

// ------------------------------------------------------------------ dashboard settings

it('lets a restaurant admin configure, override and reset branch delivery areas', function () {
    Sanctum::actingAs($this->admin);

    $this->putJson("/api/branches/{$this->branch->id}/delivery-settings/{$this->hillaCenter->id}", [
        'is_enabled' => true,
        'delivery_fee' => 2000,
    ])->assertOk();

    $this->putJson("/api/branches/{$this->branch->id}/delivery-settings/{$this->jazeera->id}", [
        'is_enabled' => true,
        'delivery_fee' => 1500,
    ])->assertOk();

    // Changing the parent price keeps the child override.
    $this->putJson("/api/branches/{$this->branch->id}/delivery-settings/{$this->hillaCenter->id}", [
        'is_enabled' => true,
        'delivery_fee' => 2500,
    ])->assertOk();

    expect(BranchDeliveryArea::where('branch_id', $this->branch->id)->count())->toBe(2);

    $tree = $this->getJson("/api/branches/{$this->branch->id}/delivery-settings")->assertOk()->json('data');
    $center = $tree[0]['children'][0]['children'][0];
    $byName = collect($center['children'])->keyBy('name_ar');

    expect($center['setting'])->toBe(['is_enabled' => true, 'delivery_fee' => 2500])
        ->and($center['selectable'])->toBeFalse()
        ->and($byName['الجزيرة']['setting']['delivery_fee'])->toBe(1500)
        ->and($byName['الجزيرة']['effective']['inherited_from'])->toBeNull()
        ->and($byName['حي ب']['setting'])->toBeNull()
        ->and($byName['حي ب']['effective']['delivery_fee'])->toBe(2500)
        ->and($byName['حي ب']['effective']['inherited_from']['name_ar'])->toBe('مركز قضاء الحلة')
        // Pending entries are never offered for configuration.
        ->and($byName)->not->toHaveKey('حي معلق')
        // Areas outside the configured parent are unavailable.
        ->and($tree[0]['children'][0]['children'][1]['effective'])->toBeNull();

    // Removing the override returns Jazeera to the inherited price.
    $this->deleteJson("/api/branches/{$this->branch->id}/delivery-settings/{$this->jazeera->id}")->assertOk();

    expect(customerLeaves(customerTree($this->branch))['الجزيرة'])->toBe(2500);
});

it('stores disabled settings with no fee and validates fees', function () {
    Sanctum::actingAs($this->admin);
    $url = "/api/branches/{$this->branch->id}/delivery-settings/{$this->jazeera->id}";

    $this->putJson($url, ['is_enabled' => false])->assertOk();
    expect(BranchDeliveryArea::where('delivery_area_id', $this->jazeera->id)->first())
        ->is_enabled->toBeFalse()
        ->delivery_fee->toBe(0);

    $this->putJson($url, ['is_enabled' => true])->assertUnprocessable()->assertJsonValidationErrors('delivery_fee');
    $this->putJson($url, ['is_enabled' => true, 'delivery_fee' => -5])->assertUnprocessable();
    $this->putJson($url, ['is_enabled' => true, 'delivery_fee' => 1500.5])->assertUnprocessable();
});

it('lets free-plan restaurants configure delivery, since they can still take delivery orders', function () {
    $this->restaurant->changeSubscriptionType(SubscriptionType::Free);
    Sanctum::actingAs($this->admin->fresh());

    $this->putJson("/api/branches/{$this->branch->id}/delivery-settings/{$this->hillaCenter->id}", [
        'is_enabled' => true,
        'delivery_fee' => 2000,
    ])->assertOk();

    $this->deleteJson("/api/branches/{$this->branch->id}/delivery-settings/{$this->hillaCenter->id}")->assertOk();
});

it('refuses settings for pending catalog areas', function () {
    Sanctum::actingAs($this->admin);

    $this->putJson("/api/branches/{$this->branch->id}/delivery-settings/{$this->pendingNeighborhood->id}", [
        'is_enabled' => true,
        'delivery_fee' => 1000,
    ])->assertUnprocessable();

    expect(BranchDeliveryArea::count())->toBe(0);
});

it('forbids managing delivery areas of another restaurant or by employees', function () {
    $foreign = Restaurant::create(['name' => 'Other', 'slug' => 'other-'.Str::lower(Str::random(6))]);
    $foreign->changeSubscriptionType(SubscriptionType::Pro);
    $foreignBranch = Branch::create(['name' => 'X', 'address' => 'Y', 'restaurant_id' => $foreign->id]);

    Sanctum::actingAs($this->admin);

    $this->getJson("/api/branches/{$foreignBranch->id}/delivery-settings")->assertForbidden();
    $this->putJson("/api/branches/{$foreignBranch->id}/delivery-settings/{$this->jazeera->id}", [
        'is_enabled' => true,
        'delivery_fee' => 0,
    ])->assertForbidden();

    $manager = User::create([
        'name' => 'Manager',
        'user_name' => Str::random(10),
        'password' => 'password',
        'restaurant_id' => $this->restaurant->id,
        'branch_id' => $this->otherBranch->id,
        'role' => 'branch_manager',
    ]);
    Sanctum::actingAs($manager);

    $this->getJson("/api/branches/{$this->otherBranch->id}/delivery-settings")->assertOk();
    $this->getJson("/api/branches/{$this->branch->id}/delivery-settings")->assertForbidden();

    $employee = User::create([
        'name' => 'Employee',
        'user_name' => Str::random(10),
        'password' => 'password',
        'restaurant_id' => $this->restaurant->id,
        'branch_id' => $this->branch->id,
        'role' => 'employee',
    ]);
    Sanctum::actingAs($employee);

    $this->getJson("/api/branches/{$this->branch->id}/delivery-settings")->assertForbidden();

    expect(BranchDeliveryArea::count())->toBe(0);
});

it('keeps catalog review away from restaurant admins', function () {
    Sanctum::actingAs($this->admin);

    $this->getJson('/api/platform-admin/delivery-areas')->assertForbidden();
    $this->patchJson("/api/platform-admin/delivery-areas/{$this->pendingNeighborhood->id}", [
        'verification_status' => 'verified',
    ])->assertForbidden();

    expect($this->pendingNeighborhood->fresh()->verification_status)->toBe('pending');
});

it('lets platform admins review pending catalog entries', function () {
    $platformAdmin = User::create([
        'name' => 'Platform',
        'user_name' => Str::random(10),
        'password' => 'password',
        'role' => User::ROLE_PLATFORM_ADMIN,
    ]);
    $this->withToken($platformAdmin->createToken('platform-admin', [User::PLATFORM_ADMIN_TOKEN_ABILITY])->plainTextToken);

    $this->getJson('/api/platform-admin/delivery-areas?status=pending')
        ->assertOk()
        ->assertJsonPath('data.0.slug', 'hayy-pending');

    $this->getJson('/api/platform-admin/delivery-areas?search=al%20JAZ')
        ->assertOk()
        ->assertJsonPath('total', 1)
        ->assertJsonPath('data.0.slug', 'jazeera');

    $this->patchJson("/api/platform-admin/delivery-areas/{$this->pendingNeighborhood->id}", [
        'verification_status' => 'verified',
        'name_en' => 'Hayy Example',
    ])->assertOk();

    // Moving an area under its own descendant is refused.
    $this->patchJson("/api/platform-admin/delivery-areas/{$this->hillaDistrict->id}", [
        'parent_id' => $this->jazeera->id,
    ])->assertUnprocessable();

    configureArea($this->branch, $this->hillaCenter, true, 2000);

    // The customer endpoint is public: drop the platform token (it is refused on restaurant routes).
    $this->withoutToken();
    app('auth')->forgetGuards();

    expect(customerLeaves(customerTree($this->branch)))->toHaveKey('حي معلق', 2000);
});
