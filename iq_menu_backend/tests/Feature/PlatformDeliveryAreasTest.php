<?php

use App\Models\DeliveryArea;
use App\Models\Restaurant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Str;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->hilla = DeliveryArea::create(['name' => 'الحلة', 'sort_order' => 1]);
    $this->jamiya = DeliveryArea::create(['parent_id' => $this->hilla->id, 'name' => 'الجمعية', 'sort_order' => 1]);
    $this->nader = DeliveryArea::create(['parent_id' => $this->hilla->id, 'name' => 'نادر ١', 'sort_order' => 2]);
    $this->musayyib = DeliveryArea::create(['name' => 'المسيب', 'sort_order' => 2]);

    $this->platformAdmin = User::create([
        'name' => 'Platform',
        'user_name' => 'platform_'.Str::random(6),
        'password' => 'password',
        'role' => User::ROLE_PLATFORM_ADMIN,
    ]);
});

/** Platform routes need a token from the platform login (with its own ability), like production. */
function actAsPlatformAdmin(): void
{
    $token = test()->platformAdmin->createToken('platform-admin', [User::PLATFORM_ADMIN_TOKEN_ABILITY])->plainTextToken;
    test()->withToken($token);
}

it('lists districts with their neighborhoods in order', function () {
    actAsPlatformAdmin();

    $data = $this->getJson('/api/platform-admin/delivery-areas')->assertOk()->json('data');

    expect(collect($data)->pluck('name')->all())->toBe(['الحلة', 'المسيب'])
        ->and(collect($data[0]['neighborhoods'])->pluck('name')->all())->toBe(['الجمعية', 'نادر ١'])
        ->and($data[1]['neighborhoods'])->toBe([]);
});

it('adds districts and neighborhoods at the end', function () {
    actAsPlatformAdmin();

    $this->postJson('/api/platform-admin/delivery-areas', ['name' => ' الكفل '])
        ->assertCreated()
        ->assertJsonPath('data.name', 'الكفل')
        ->assertJsonPath('data.parent_id', null)
        ->assertJsonPath('data.sort_order', 3);

    $this->postJson('/api/platform-admin/delivery-areas', ['name' => 'نادر ٢', 'parent_id' => $this->hilla->id])
        ->assertCreated()
        ->assertJsonPath('data.sort_order', 3);

    // The same neighborhood name is fine under another district.
    $this->postJson('/api/platform-admin/delivery-areas', ['name' => 'الجمعية', 'parent_id' => $this->musayyib->id])
        ->assertCreated();
});

it('refuses a duplicate name in the same place and a third level', function () {
    actAsPlatformAdmin();

    $this->postJson('/api/platform-admin/delivery-areas', ['name' => 'الحلة'])->assertUnprocessable()->assertJsonValidationErrors('name');
    $this->postJson('/api/platform-admin/delivery-areas', ['name' => 'الجمعية', 'parent_id' => $this->hilla->id])->assertUnprocessable();
    $this->postJson('/api/platform-admin/delivery-areas', ['name' => 'فرعي', 'parent_id' => $this->jamiya->id])->assertUnprocessable()->assertJsonValidationErrors('parent_id');
    $this->patchJson("/api/platform-admin/delivery-areas/{$this->nader->id}", ['name' => 'الجمعية'])->assertUnprocessable();
});

it('renames an area', function () {
    actAsPlatformAdmin();

    $this->patchJson("/api/platform-admin/delivery-areas/{$this->nader->id}", ['name' => 'نادر الأول'])->assertOk();

    expect($this->nader->fresh()->name)->toBe('نادر الأول');
});

it('moves an area up and down among its siblings', function () {
    actAsPlatformAdmin();

    $this->postJson("/api/platform-admin/delivery-areas/{$this->nader->id}/move", ['direction' => 'up'])->assertOk();
    expect($this->hilla->children()->pluck('name')->all())->toBe(['نادر ١', 'الجمعية']);

    // Already first: nothing changes.
    $this->postJson("/api/platform-admin/delivery-areas/{$this->nader->id}/move", ['direction' => 'up'])->assertOk();
    expect($this->hilla->children()->pluck('name')->all())->toBe(['نادر ١', 'الجمعية']);

    $this->postJson("/api/platform-admin/delivery-areas/{$this->hilla->id}/move", ['direction' => 'down'])->assertOk();
    expect(DeliveryArea::districts()->pluck('name')->all())->toBe(['المسيب', 'الحلة']);
});

it('deletes a district with its neighborhoods', function () {
    actAsPlatformAdmin();

    $this->deleteJson("/api/platform-admin/delivery-areas/{$this->hilla->id}")->assertOk();

    expect(DeliveryArea::pluck('name')->all())->toBe(['المسيب']);
});

it('refuses restaurant users', function () {
    $restaurant = Restaurant::create(['name' => 'Resto', 'slug' => 'resto-'.Str::lower(Str::random(6))]);
    Sanctum::actingAs(User::create([
        'name' => 'Admin',
        'user_name' => Str::random(10),
        'password' => 'password',
        'restaurant_id' => $restaurant->id,
        'role' => 'admin',
    ]));

    $this->getJson('/api/platform-admin/delivery-areas')->assertForbidden();
    $this->postJson('/api/platform-admin/delivery-areas', ['name' => 'جديد'])->assertForbidden();
    $this->deleteJson("/api/platform-admin/delivery-areas/{$this->hilla->id}")->assertForbidden();

    expect(DeliveryArea::count())->toBe(4);
});
