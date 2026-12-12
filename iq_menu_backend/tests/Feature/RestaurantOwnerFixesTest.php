<?php

use App\Enums\SubscriptionType;
use App\Mail\ResetPasswordMail;
use App\Models\Branch;
use App\Models\Order;
use App\Models\Restaurant;
use App\Models\Table;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Laravel\Sanctum\PersonalAccessToken;
use Laravel\Sanctum\Sanctum;

uses(RefreshDatabase::class);

beforeEach(function () {
    $this->restaurant = Restaurant::create(['name' => 'Owner Place', 'slug' => 'owner-place']);
    $this->restaurant->settings()->create(['logo_url' => '', 'title' => 'Owner Place', 'primary_color' => '#B42318']);
    $this->restaurant->changeSubscriptionType(SubscriptionType::Pro);
    $this->owner = User::create([
        'name' => 'Owner', 'user_name' => 'owner_fix', 'password' => Hash::make('old-password'),
        'email' => 'owner@example.com', 'restaurant_id' => $this->restaurant->id, 'role' => 'admin',
    ]);
});

function ownerFixRegistration(array $admin = [], array $settings = []): array
{
    return [
        'restaurant' => ['name' => 'Fresh Place'],
        'admin' => ['name' => 'Admin', 'user_name' => 'admin_'.Str::random(8), 'password' => 'password', 'phone' => '0770 123 4567', ...$admin],
        'settings' => ['logo_url' => 'https://example.com/logo.png', 'title' => 'Fresh Place', 'primary_color' => '#B42318', ...$settings],
    ];
}

function ownerFixPlatformToken(): string
{
    $admin = User::create([
        'name' => 'Root', 'user_name' => 'root_fix', 'password' => Hash::make('secret-pass'),
        'role' => User::ROLE_PLATFORM_ADMIN, 'restaurant_id' => null,
    ]);

    return $admin->createToken('platform-admin', [User::PLATFORM_ADMIN_TOKEN_ABILITY], now()->addHour())->plainTextToken;
}

/*
| Sign-up: phone required, email optional, logo optional
*/

it('requires a valid phone at sign-up and stores it normalized', function () {
    $this->postJson('/api/restaurant', ownerFixRegistration(['phone' => null]))
        ->assertUnprocessable()->assertJsonValidationErrors('admin.phone');

    $this->postJson('/api/restaurant', ownerFixRegistration(['phone' => '12345']))
        ->assertUnprocessable()->assertJsonValidationErrors('admin.phone');

    $this->postJson('/api/restaurant', ownerFixRegistration(['phone' => '+964 770 123 4567']))
        ->assertCreated()
        ->assertJsonPath('admin.phone', '07701234567');
});

it('accepts sign-up without an email, and stores a given email in lower case', function () {
    $this->postJson('/api/restaurant', ownerFixRegistration())
        ->assertCreated()
        ->assertJsonPath('admin.email', null);

    $this->postJson('/api/restaurant', ownerFixRegistration(['email' => ' New.Owner@Example.COM ']))
        ->assertCreated()
        ->assertJsonPath('admin.email', 'new.owner@example.com');
});

it('rejects an email another account already uses', function () {
    $this->postJson('/api/restaurant', ownerFixRegistration(['email' => 'OWNER@example.com']))
        ->assertUnprocessable()->assertJsonValidationErrors('admin.email');
});

it('lets owners sign up without a logo', function () {
    $this->postJson('/api/restaurant', ownerFixRegistration(settings: ['logo_url' => null]))
        ->assertCreated()
        ->assertJsonPath('settings.logo_url', '');
});

/*
| Own account: email and phone
*/

it('lets staff add, change and clear their email and phone', function () {
    Sanctum::actingAs($this->owner);

    $this->putJson('/api/account', ['email' => 'Changed@Example.com', 'phone' => '+9647801234567'])
        ->assertOk()
        ->assertJsonPath('user.email', 'changed@example.com')
        ->assertJsonPath('user.phone', '07801234567');

    $this->putJson('/api/account', ['email' => '', 'phone' => ''])
        ->assertOk()
        ->assertJsonPath('user.email', null)
        ->assertJsonPath('user.phone', null);

    $this->putJson('/api/account', ['phone' => '0123'])
        ->assertUnprocessable()->assertJsonValidationErrors('phone');
});

/*
| Forgotten password
*/

it('emails a reset link to an account with that email, and answers the same for unknown emails', function () {
    Mail::fake();

    $known = $this->postJson('/api/password/forgot', ['email' => 'Owner@Example.com'])->assertOk()->json('message');
    $unknown = $this->postJson('/api/password/forgot', ['email' => 'nobody@example.com'])->assertOk()->json('message');

    expect($known)->toBe($unknown);

    Mail::assertSent(ResetPasswordMail::class, function (ResetPasswordMail $mail) {
        return $mail->hasTo('owner@example.com')
            && str_contains($mail->resetUrl, '/reset-password?token=')
            && str_contains($mail->resetUrl, 'email=owner%40example.com');
    });
    Mail::assertSentCount(1);
});

it('resets the password with a valid link, once, and signs out every session', function () {
    Mail::fake();
    $this->owner->createToken('dashboard');

    $this->postJson('/api/password/forgot', ['email' => 'owner@example.com'])->assertOk();

    $url = null;
    Mail::assertSent(ResetPasswordMail::class, function (ResetPasswordMail $mail) use (&$url) {
        $url = $mail->resetUrl;

        return true;
    });
    parse_str(parse_url($url, PHP_URL_QUERY), $query);

    $payload = ['email' => $query['email'], 'token' => $query['token'], 'password' => 'brand-new-pass', 'password_confirmation' => 'brand-new-pass'];

    $this->postJson('/api/password/reset', $payload)->assertOk();

    expect(Hash::check('brand-new-pass', $this->owner->fresh()->password))->toBeTrue()
        ->and(PersonalAccessToken::where('tokenable_id', $this->owner->id)->count())->toBe(0);

    // The link works only once.
    $this->postJson('/api/password/reset', $payload)
        ->assertUnprocessable()
        ->assertJsonPath('code', 'invalid_reset_token');
});

it('refuses a wrong or expired reset token', function () {
    DB::table('password_reset_tokens')->insert([
        'user_name' => $this->owner->user_name, 'token' => Hash::make('right-token'), 'created_at' => now()->subMinutes(61),
    ]);

    $payload = ['email' => 'owner@example.com', 'password' => 'brand-new-pass', 'password_confirmation' => 'brand-new-pass'];

    $this->postJson('/api/password/reset', [...$payload, 'token' => 'right-token'])
        ->assertUnprocessable()->assertJsonPath('code', 'invalid_reset_token');

    DB::table('password_reset_tokens')->update(['created_at' => now()]);

    $this->postJson('/api/password/reset', [...$payload, 'token' => 'wrong-token'])
        ->assertUnprocessable()->assertJsonPath('code', 'invalid_reset_token');

    expect(Hash::check('old-password', $this->owner->fresh()->password))->toBeTrue();
});

/*
| Subscription end date and the 3 free days after it
*/

it('reports the subscription state as the end date approaches and passes', function () {
    $states = [
        [now()->addDays(30), 'active', 'pro'],
        [now()->addDays(5), 'expiring_soon', 'pro'],
        [now()->subDay(), 'grace', 'pro'],
        [now()->subDays(4), 'expired', 'free'],
    ];

    foreach ($states as [$expiresAt, $state, $currentPlan]) {
        $this->restaurant->changeSubscriptionType(SubscriptionType::Pro, $expiresAt);
        $restaurant = $this->restaurant->fresh();

        expect($restaurant->subscription['state'])->toBe($state)
            ->and($restaurant->subscription['current_plan'])->toBe($currentPlan)
            ->and($restaurant->subscription['plan'])->toBe('pro');
    }
});

it('keeps full access during the free days, then makes the dashboard read-only', function () {
    Sanctum::actingAs($this->owner);

    $this->restaurant->changeSubscriptionType(SubscriptionType::Pro, now()->subDays(2));

    $this->getJson('/api/user')
        ->assertJsonPath('restaurant.plan_features.allows_management', true)
        ->assertJsonPath('restaurant.subscription.state', 'grace');
    $this->postJson('/api/categories', ['name' => 'Drinks'])->assertCreated();

    $this->restaurant->changeSubscriptionType(SubscriptionType::Pro, now()->subDays(3)->subMinute());
    // A new request loads the user and restaurant again.
    Sanctum::actingAs($this->owner->fresh());

    $this->getJson('/api/user')
        ->assertJsonPath('restaurant.plan_features.allows_management', false)
        ->assertJsonPath('restaurant.subscription.state', 'expired');
    $this->postJson('/api/categories', ['name' => 'Desserts'])
        ->assertForbidden()
        ->assertJsonPath('code', 'subscription_required');
});

it('lets platform admins set the end date, and clears it on the free plan', function () {
    $token = ownerFixPlatformToken();

    $this->withToken($token)
        ->patchJson("/api/platform-admin/restaurants/{$this->restaurant->id}/subscription", [
            'subscription_type' => 'basic', 'subscription_expires_at' => '2027-01-31',
        ])->assertOk();

    // The end of 31 January in Baghdad (UTC+3).
    expect($this->restaurant->fresh()->subscription_expires_at->toIso8601String())->toBe('2027-01-31T20:59:59+00:00');

    $this->withToken($token)
        ->patchJson("/api/platform-admin/restaurants/{$this->restaurant->id}/subscription", [
            'subscription_type' => 'free', 'subscription_expires_at' => '2027-01-31',
        ])->assertOk();

    expect($this->restaurant->fresh()->subscription_expires_at)->toBeNull();
});

/*
| Dashboard sales figures
*/

it('shows sales to the admin without rejected or cancelled orders', function () {
    $branch = Branch::create(['name' => 'Main', 'address' => 'Street', 'restaurant_id' => $this->restaurant->id]);

    foreach ([['completed', 10000], ['pending', 5000], ['rejected', 99000], ['cancelled', 99000]] as [$status, $total]) {
        Order::create([
            'restaurant_id' => $this->restaurant->id, 'branch_id' => $branch->id, 'order_type' => 'pickup',
            'customer_name' => 'Customer', 'customer_phone_number' => '07701234567',
            'status' => $status, 'total_price' => $total, 'subtotal' => $total,
        ]);
    }

    Sanctum::actingAs($this->owner);

    $this->getJson('/api/dashboard/summary')
        ->assertOk()
        ->assertJsonPath('sales.today.revenue', 15000)
        ->assertJsonPath('sales.today.orders', 2)
        ->assertJsonPath('sales.month.revenue', 15000)
        ->assertJsonPath('sales.average_order_value', 7500);

    $employee = User::create([
        'name' => 'Cashier', 'user_name' => 'cashier_fix', 'password' => 'password',
        'restaurant_id' => $this->restaurant->id, 'branch_id' => $branch->id, 'role' => 'employee',
    ]);
    Sanctum::actingAs($employee);

    $this->getJson('/api/dashboard/summary')->assertOk()->assertJsonPath('sales', null);
});

/*
| Tables: only in the user's own branches
*/

it('creates tables only in a branch of the user own restaurant', function () {
    $own = Branch::create(['name' => 'Main', 'address' => 'Street', 'restaurant_id' => $this->restaurant->id]);

    $other = Restaurant::create(['name' => 'Other', 'slug' => 'other-place']);
    $otherBranch = Branch::create(['name' => 'Theirs', 'address' => 'Street', 'restaurant_id' => $other->id]);

    Sanctum::actingAs($this->owner);

    $this->postJson('/api/tables/bulk', ['count' => 3, 'branch_id' => $otherBranch->id])->assertForbidden();
    $this->postJson('/api/tables/bulk', ['count' => 3, 'branch_id' => $own->id])->assertOk();

    expect(Table::where('branch_id', $otherBranch->id)->count())->toBe(0)
        ->and(Table::where('branch_id', $own->id)->count())->toBe(3);
});
