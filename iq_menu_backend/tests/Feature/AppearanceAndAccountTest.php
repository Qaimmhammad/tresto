<?php

use App\Enums\SubscriptionType;
use App\Models\Branch;
use App\Models\Restaurant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->restaurant = Restaurant::create(['name' => 'Old Name', 'slug' => 'old-name']);
    $this->restaurant->changeSubscriptionType(SubscriptionType::Pro);
    $this->restaurant->settings()->create(['logo_url' => '', 'title' => 'Old title', 'primary_color' => '#B42318']);
    $this->branch = Branch::create(['name' => 'Main', 'address' => 'Street', 'restaurant_id' => $this->restaurant->id]);

    $this->admin = User::create([
        'name' => 'Owner', 'user_name' => 'owner_look', 'password' => Hash::make('password'),
        'restaurant_id' => $this->restaurant->id, 'role' => 'admin',
    ]);
    $this->manager = User::create([
        'name' => 'Manager', 'user_name' => 'manager_look', 'password' => Hash::make('password'),
        'restaurant_id' => $this->restaurant->id, 'branch_id' => $this->branch->id, 'role' => 'branch_manager',
    ]);
    $this->employee = User::create([
        'name' => 'Employee', 'user_name' => 'employee_look', 'password' => Hash::make('password'),
        'restaurant_id' => $this->restaurant->id, 'branch_id' => $this->branch->id, 'role' => 'employee',
    ]);
});

function appearancePayload(array $overrides = []): array
{
    return [
        'name' => 'New Name',
        'business_type' => 'cafe',
        'title' => 'Welcome',
        'subtitle' => 'Fresh every day',
        'primary_color' => '#1D4ED8',
        'secondary_color' => '#FACC15',
        'logo_url' => 'https://example.com/logo.webp',
        'hero_image_url' => 'https://example.com/cover.webp',
        ...$overrides,
    ];
}

it('shows the admin their restaurant appearance', function () {
    Sanctum::actingAs($this->admin);

    $this->getJson('/api/restaurant/appearance')
        ->assertOk()
        ->assertJsonPath('restaurant.name', 'Old Name')
        ->assertJsonPath('settings.title', 'Old title');
});

it('lets the admin change the name, texts, images and colors and moves the slug to the new name', function () {
    Sanctum::actingAs($this->admin);

    $this->putJson('/api/restaurant/appearance', appearancePayload())
        ->assertOk()
        ->assertJsonPath('restaurant.name', 'New Name')
        ->assertJsonPath('restaurant.slug', 'new-name')
        ->assertJsonPath('restaurant.business_type', 'cafe')
        ->assertJsonPath('settings.primary_color', '#1D4ED8')
        ->assertJsonPath('settings.hero_image_url', 'https://example.com/cover.webp');

    $this->getJson('/api/restaurant/slug?slug=new-name')
        ->assertOk()
        ->assertJsonPath('restaurant.name', 'New Name')
        ->assertJsonPath('restaurant_settings.title', 'Welcome')
        ->assertJsonPath('restaurant_settings.subtitle', 'Fresh every day');
});

it('keeps the slug when the name is unchanged and avoids slugs taken by others', function () {
    Sanctum::actingAs($this->admin);

    $this->putJson('/api/restaurant/appearance', appearancePayload(['name' => 'Old Name']))
        ->assertOk()
        ->assertJsonPath('restaurant.slug', 'old-name');

    Restaurant::create(['name' => 'Taken Name', 'slug' => 'taken-name']);

    $this->putJson('/api/restaurant/appearance', appearancePayload(['name' => 'Taken Name']))
        ->assertOk()
        ->assertJsonPath('restaurant.slug', 'taken-name-2');
});

it('creates the settings row when the restaurant has none and accepts a missing logo', function () {
    $this->restaurant->settings()->delete();
    Sanctum::actingAs($this->admin);

    $this->putJson('/api/restaurant/appearance', appearancePayload(['logo_url' => null, 'secondary_color' => null]))
        ->assertOk()
        ->assertJsonPath('settings.logo_url', '')
        ->assertJsonPath('settings.secondary_color', null);

    expect($this->restaurant->settings()->count())->toBe(1);
});

it('rejects invalid appearance data', function (array $overrides, string $field) {
    Sanctum::actingAs($this->admin);

    $this->putJson('/api/restaurant/appearance', appearancePayload($overrides))
        ->assertUnprocessable()
        ->assertJsonValidationErrors($field);
})->with([
    'short name' => [['name' => 'ab'], 'name'],
    'missing title' => [['title' => ''], 'title'],
    'bad color' => [['primary_color' => 'red'], 'primary_color'],
    'bad secondary color' => [['secondary_color' => '#12345'], 'secondary_color'],
    'bad logo url' => [['logo_url' => 'not a url'], 'logo_url'],
    'unknown business type' => [['business_type' => 'spaceship'], 'business_type'],
]);

it('does not let branch managers or employees change the appearance', function (string $who) {
    Sanctum::actingAs($this->{$who});

    $this->getJson('/api/restaurant/appearance')->assertForbidden();
    $this->putJson('/api/restaurant/appearance', appearancePayload())->assertForbidden();

    expect($this->restaurant->fresh()->name)->toBe('Old Name');
})->with(['manager', 'employee']);

it('only ever changes the admin\'s own restaurant', function () {
    $other = Restaurant::create(['name' => 'Other Place', 'slug' => 'other-place']);
    $other->changeSubscriptionType(SubscriptionType::Pro);
    $other->settings()->create(['logo_url' => '', 'title' => 'Other', 'primary_color' => '#000000']);

    Sanctum::actingAs($this->admin);

    $this->putJson('/api/restaurant/appearance', appearancePayload(['restaurant_id' => $other->id]))->assertOk();

    expect($other->fresh()->name)->toBe('Other Place')
        ->and($other->settings->fresh()->title)->toBe('Other')
        ->and($this->restaurant->fresh()->name)->toBe('New Name');
});

it('keeps appearance read-only on the free plan', function () {
    $this->restaurant->changeSubscriptionType(SubscriptionType::Free);
    Sanctum::actingAs($this->admin);

    $this->putJson('/api/restaurant/appearance', appearancePayload())
        ->assertForbidden()
        ->assertJsonPath('code', 'subscription_required');
});

it('lets every role edit their own name and username', function (string $who) {
    Sanctum::actingAs($this->{$who});

    $this->putJson('/api/account', ['name' => 'Renamed', 'user_name' => "{$who}_renamed"])
        ->assertOk()
        ->assertJsonPath('user.name', 'Renamed')
        ->assertJsonPath('user.user_name', "{$who}_renamed");
})->with(['admin', 'manager', 'employee']);

it('ignores role, branch and restaurant sent to the account endpoint', function () {
    $other = Restaurant::create(['name' => 'Other Place', 'slug' => 'other-place-2']);
    Sanctum::actingAs($this->employee);

    $this->putJson('/api/account', [
        'name' => 'Still Employee',
        'role' => 'admin',
        'branch_id' => null,
        'restaurant_id' => $other->id,
    ])->assertOk();

    $employee = $this->employee->fresh();

    expect($employee->role)->toBe('employee')
        ->and($employee->branch_id)->toBe($this->branch->id)
        ->and($employee->restaurant_id)->toBe($this->restaurant->id);
});

it('rejects a username that another account uses', function () {
    Sanctum::actingAs($this->employee);

    $this->putJson('/api/account', ['user_name' => 'owner_look'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('user_name');
});

it('changes the password only with the correct current password and a confirmation', function () {
    Sanctum::actingAs($this->manager);

    $this->putJson('/api/account', [
        'current_password' => 'wrong-password',
        'password' => 'new-password-1',
        'password_confirmation' => 'new-password-1',
    ])->assertUnprocessable()->assertJsonValidationErrors('current_password');

    $this->putJson('/api/account', [
        'password' => 'new-password-1',
        'password_confirmation' => 'new-password-1',
    ])->assertUnprocessable()->assertJsonValidationErrors('current_password');

    $this->putJson('/api/account', [
        'current_password' => 'password',
        'password' => 'new-password-1',
        'password_confirmation' => 'something-else',
    ])->assertUnprocessable()->assertJsonValidationErrors('password');

    $this->putJson('/api/account', [
        'current_password' => 'password',
        'password' => 'new-password-1',
        'password_confirmation' => 'new-password-1',
    ])->assertOk();

    expect(Hash::check('new-password-1', $this->manager->fresh()->password))->toBeTrue();
});

it('signs the account out of its other sessions after a password change', function () {
    $this->employee->createToken('other-device');
    $current = $this->employee->createToken('this-device')->plainTextToken;

    $this->withToken($current)->putJson('/api/account', [
        'current_password' => 'password',
        'password' => 'new-password-1',
        'password_confirmation' => 'new-password-1',
    ])->assertOk();

    expect($this->employee->tokens()->pluck('name')->all())->toBe(['this-device']);

    $this->postJson('/api/login', ['user_name' => 'employee_look', 'password' => 'new-password-1'])->assertOk();
});

it('includes the branch name in the current user payload', function () {
    Sanctum::actingAs($this->employee);

    $this->getJson('/api/user')->assertOk()->assertJsonPath('user.branch.name', 'Main');
});

it('lets free-plan staff still edit their own account', function () {
    $this->restaurant->changeSubscriptionType(SubscriptionType::Free);
    Sanctum::actingAs($this->employee);

    $this->putJson('/api/account', ['name' => 'Free Plan User'])->assertOk();
});
