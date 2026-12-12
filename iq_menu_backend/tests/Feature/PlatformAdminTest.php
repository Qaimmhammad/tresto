<?php

use App\Enums\RestaurantStatus;
use App\Enums\SubscriptionType;
use App\Models\Branch;
use App\Models\Restaurant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;
use Laravel\Sanctum\PersonalAccessToken;

uses(RefreshDatabase::class);

function makePlatformAdmin(string $userName = 'platform_root', string $password = 'Str0ng-Platform-Pass!'): User
{
    return User::create([
        'name' => 'Platform Root',
        'user_name' => $userName,
        'password' => Hash::make($password),
        'role' => User::ROLE_PLATFORM_ADMIN,
        'restaurant_id' => null,
        'branch_id' => null,
    ]);
}

function platformToken(User $user): string
{
    return $user->createToken('platform-admin', [User::PLATFORM_ADMIN_TOKEN_ABILITY], now()->addHours(12))->plainTextToken;
}

/**
 * @return array{restaurant: Restaurant, admin: User}
 */
function makeRestaurantWithAdmin(string $slug = 'demo'): array
{
    $restaurant = Restaurant::create(['name' => 'Demo '.$slug, 'slug' => $slug]);
    $restaurant->settings()->create(['logo_url' => '', 'title' => 'Demo', 'primary_color' => '#B42318']);

    $admin = User::create([
        'name' => 'Owner', 'user_name' => 'owner_'.$slug, 'password' => Hash::make('owner-password'),
        'role' => 'admin', 'restaurant_id' => $restaurant->id,
    ]);

    return ['restaurant' => $restaurant, 'admin' => $admin];
}

it('creates a platform admin with a generated password through the artisan command', function () {
    $exitCode = Artisan::call('platform-admin:create', ['user_name' => 'mohammad', '--name' => 'mohammad']);
    $output = Artisan::output();

    expect($exitCode)->toBe(0);
    preg_match('/Password: (\S+)/', $output, $matches);
    $password = $matches[1];

    $admin = User::where('user_name', 'mohammad')->first();

    expect($admin->role)->toBe(User::ROLE_PLATFORM_ADMIN)
        ->and($admin->restaurant_id)->toBeNull()
        ->and(strlen($password))->toBe(24)
        ->and($admin->password)->not->toBe($password)
        ->and(Hash::check($password, $admin->password))->toBeTrue();
});

it('refuses to overwrite an existing account without --reset and resets with it', function () {
    $admin = makePlatformAdmin('qaim');
    platformToken($admin);

    expect(Artisan::call('platform-admin:create', ['user_name' => 'qaim']))->toBe(1);

    expect(Artisan::call('platform-admin:create', ['user_name' => 'qaim', '--reset' => true]))->toBe(0);
    preg_match('/Password: (\S+)/', Artisan::output(), $matches);

    expect(Hash::check($matches[1], $admin->fresh()->password))->toBeTrue()
        ->and($admin->tokens()->count())->toBe(0);
});

it('never turns a restaurant user into a platform admin', function () {
    ['admin' => $owner] = makeRestaurantWithAdmin();

    expect(Artisan::call('platform-admin:create', ['user_name' => $owner->user_name, '--reset' => true]))->toBe(1)
        ->and($owner->fresh()->role)->toBe('admin');
});

it('logs platform admins in with an expiring platform token', function () {
    makePlatformAdmin();

    $response = $this->postJson('/api/platform-admin/login', [
        'user_name' => 'platform_root', 'password' => 'Str0ng-Platform-Pass!',
    ])->assertOk();

    $token = PersonalAccessToken::findToken($response->json('token'));

    expect($token->abilities)->toBe([User::PLATFORM_ADMIN_TOKEN_ABILITY])
        ->and($token->expires_at)->not->toBeNull();

    $this->withToken($response->json('token'))
        ->getJson('/api/platform-admin/me')
        ->assertOk()
        ->assertJsonPath('user.user_name', 'platform_root');
});

it('rejects wrong passwords and restaurant users on the platform login', function () {
    makePlatformAdmin();
    makeRestaurantWithAdmin();

    $this->postJson('/api/platform-admin/login', ['user_name' => 'platform_root', 'password' => 'wrong'])
        ->assertUnauthorized();

    $this->postJson('/api/platform-admin/login', ['user_name' => 'owner_demo', 'password' => 'owner-password'])
        ->assertUnauthorized();
});

it('rate limits the platform login', function () {
    makePlatformAdmin();

    foreach (range(1, 5) as $attempt) {
        $this->postJson('/api/platform-admin/login', ['user_name' => 'platform_root', 'password' => 'wrong'])
            ->assertUnauthorized();
    }

    $this->postJson('/api/platform-admin/login', ['user_name' => 'platform_root', 'password' => 'wrong'])
        ->assertTooManyRequests();
});

it('does not let platform admins use the restaurant login', function () {
    makePlatformAdmin();

    $this->postJson('/api/login', ['user_name' => 'platform_root', 'password' => 'Str0ng-Platform-Pass!'])
        ->assertNotFound();
});

it('blocks restaurant admins from every platform route', function () {
    ['admin' => $owner, 'restaurant' => $restaurant] = makeRestaurantWithAdmin();
    $token = $owner->createToken('dashboard')->plainTextToken;

    $this->withToken($token)->getJson('/api/platform-admin/restaurants')->assertForbidden();
    $this->withToken($token)->getJson('/api/platform-admin/stats')->assertForbidden();
    $this->withToken($token)
        ->patchJson("/api/platform-admin/restaurants/{$restaurant->id}/status", ['status' => 'active'])
        ->assertForbidden();
});

it('blocks unauthenticated requests to platform routes', function () {
    $this->getJson('/api/platform-admin/restaurants')->assertUnauthorized();
});

it('blocks platform admins from restaurant routes', function () {
    $token = platformToken(makePlatformAdmin());

    $this->withToken($token)->getJson('/api/user')->assertForbidden();
    $this->withToken($token)->getJson('/api/dashboard/summary')->assertForbidden();
    $this->withToken($token)->postJson('/api/branches', ['name' => 'X', 'address' => 'Y'])->assertForbidden();
});

it('requires the platform token ability, not just the role', function () {
    $admin = makePlatformAdmin();
    $wildcardToken = $admin->createToken('dashboard')->plainTextToken;

    $this->withToken($wildcardToken)->getJson('/api/platform-admin/restaurants')->assertForbidden();
});

it('lists, filters and searches restaurants with their stats', function () {
    makeRestaurantWithAdmin('alpha');
    ['restaurant' => $beta] = makeRestaurantWithAdmin('beta');
    $beta->changeStatus(RestaurantStatus::Suspended);

    $token = platformToken(makePlatformAdmin());

    $this->withToken($token)->getJson('/api/platform-admin/restaurants')
        ->assertOk()
        ->assertJsonPath('total', 2)
        ->assertJsonStructure(['data' => [['id', 'name', 'slug', 'status', 'subscription_type', 'business_type', 'availability', 'branches_count', 'orders_count', 'revenue', 'admins', 'settings']]]);

    $this->withToken($token)->getJson('/api/platform-admin/restaurants?status=suspended')
        ->assertOk()
        ->assertJsonPath('total', 1)
        ->assertJsonPath('data.0.slug', 'beta');

    $this->withToken($token)->getJson('/api/platform-admin/restaurants?search=owner_alpha')
        ->assertOk()
        ->assertJsonPath('total', 1)
        ->assertJsonPath('data.0.slug', 'alpha');

    $this->withToken($token)->getJson('/api/platform-admin/stats')
        ->assertOk()
        ->assertJsonPath('data.restaurants_count', 2)
        ->assertJsonPath('data.restaurants_by_status.suspended', 1);
});

it('shows full restaurant details', function () {
    ['restaurant' => $restaurant] = makeRestaurantWithAdmin();
    Branch::create(['name' => 'Main', 'address' => 'Baghdad', 'restaurant_id' => $restaurant->id]);

    $this->withToken(platformToken(makePlatformAdmin()))
        ->getJson("/api/platform-admin/restaurants/{$restaurant->id}")
        ->assertOk()
        ->assertJsonPath('data.restaurant.slug', 'demo')
        ->assertJsonPath('data.restaurant.branches.0.name', 'Main')
        ->assertJsonPath('data.restaurant.users.0.user_name', 'owner_demo')
        ->assertJsonPath('data.stats.orders_count', 0);
});

it('creates a restaurant with an admin and a generated password', function () {
    $response = $this->withToken(platformToken(makePlatformAdmin()))
        ->postJson('/api/platform-admin/restaurants', [
            'restaurant' => ['name' => 'New Cafe', 'business_type' => 'cafe', 'subscription_type' => 'pro', 'status' => 'inactive'],
            'admin' => ['name' => 'New Owner', 'user_name' => 'new_owner'],
        ])
        ->assertCreated()
        ->assertJsonPath('data.restaurant.subscription_type', 'pro')
        ->assertJsonPath('data.restaurant.status', 'inactive')
        ->assertJsonPath('data.restaurant.business_type', 'cafe');

    $password = $response->json('data.generated_password');
    $owner = User::where('user_name', 'new_owner')->first();

    expect($password)->toBeString()
        ->and(Hash::check($password, $owner->password))->toBeTrue()
        ->and($owner->role)->toBe('admin');
});

it('updates name and business type, but never the slug or the plan', function () {
    ['restaurant' => $restaurant] = makeRestaurantWithAdmin();

    $this->withToken(platformToken(makePlatformAdmin()))
        ->patchJson("/api/platform-admin/restaurants/{$restaurant->id}", [
            'name' => 'Renamed', 'business_type' => 'bakery', 'subscription_type' => 'pro', 'slug' => 'hijacked',
        ])
        ->assertOk();

    $restaurant->refresh();

    // The plan only changes through the dedicated (logged) subscription endpoint.
    expect($restaurant->name)->toBe('Renamed')
        ->and($restaurant->slug)->toBe('demo')
        ->and($restaurant->subscription_type)->toBe(SubscriptionType::Free);
});

it('suspends a restaurant, signs its staff out and blocks their login', function () {
    ['restaurant' => $restaurant, 'admin' => $owner] = makeRestaurantWithAdmin();
    $owner->createToken('dashboard');

    $this->withToken(platformToken(makePlatformAdmin()))
        ->patchJson("/api/platform-admin/restaurants/{$restaurant->id}/status", ['status' => 'suspended'])
        ->assertOk()
        ->assertJsonPath('data.status', 'suspended')
        ->assertJsonPath('data.availability.accepts_orders', false);

    expect($owner->tokens()->count())->toBe(0);

    $this->withoutToken()
        ->postJson('/api/login', ['user_name' => 'owner_demo', 'password' => 'owner-password'])
        ->assertForbidden()
        ->assertJsonPath('code', 'restaurant_not_active');
});

it('resets the restaurant admin password', function () {
    ['restaurant' => $restaurant, 'admin' => $owner] = makeRestaurantWithAdmin();

    $password = $this->withToken(platformToken(makePlatformAdmin()))
        ->postJson("/api/platform-admin/restaurants/{$restaurant->id}/admin-password")
        ->assertOk()
        ->json('data.password');

    expect(Hash::check($password, $owner->fresh()->password))->toBeTrue();
});

it('deletes a restaurant only with the slug confirmation', function () {
    ['restaurant' => $restaurant, 'admin' => $owner] = makeRestaurantWithAdmin();
    $owner->createToken('dashboard');
    $token = platformToken(makePlatformAdmin());

    $this->withToken($token)
        ->deleteJson("/api/platform-admin/restaurants/{$restaurant->id}", ['confirm_slug' => 'wrong'])
        ->assertUnprocessable();

    $this->withToken($token)
        ->deleteJson("/api/platform-admin/restaurants/{$restaurant->id}", ['confirm_slug' => 'demo'])
        ->assertOk();

    expect(Restaurant::find($restaurant->id))->toBeNull()
        ->and(User::find($owner->id))->toBeNull()
        ->and(PersonalAccessToken::where('tokenable_id', $owner->id)->count())->toBe(0);
});

it('never accepts platform-level fields from public registration', function () {
    $this->postJson('/api/restaurant', [
        'restaurant' => ['name' => 'Sneaky', 'status' => 'suspended', 'subscription_type' => 'pro', 'is_manually_closed' => true],
        'admin' => ['name' => 'Admin', 'user_name' => 'admin_'.Str::random(6), 'password' => 'password', 'phone' => '07701234567', 'role' => 'platform_admin'],
        'settings' => ['logo_url' => 'https://example.com/logo.png', 'title' => 'Sneaky', 'primary_color' => '#B42318'],
    ])->assertCreated()
        ->assertJsonPath('restaurant.status', 'active')
        ->assertJsonPath('restaurant.subscription_type', 'free')
        ->assertJsonPath('restaurant.is_manually_closed', false)
        ->assertJsonPath('admin.role', 'admin');
});
