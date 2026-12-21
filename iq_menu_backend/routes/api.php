<?php

use App\Http\Controllers\BranchController;
use App\Http\Controllers\CategoryController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\DeliveryAreaController;
use App\Http\Controllers\DiscountController;
use App\Http\Controllers\MealController;
use App\Http\Controllers\OrderController;
use App\Http\Controllers\PasswordResetController;
use App\Http\Controllers\PlatformAdmin\PlatformAuthController;
use App\Http\Controllers\PlatformAdmin\PlatformDeliveryAreaController;
use App\Http\Controllers\PlatformAdmin\PlatformRestaurantController;
use App\Http\Controllers\PromoCodeController;
use App\Http\Controllers\RestaurantController;
use App\Http\Controllers\TableController;
use App\Http\Controllers\UserController;
use Illuminate\Broadcasting\BroadcastController;
use Illuminate\Support\Facades\Route;

Route::get('/restaurant/slug', [RestaurantController::class, 'getRestaurantBySlug']);

Route::get('/order-tracking/{trackingToken}', [OrderController::class, 'track'])
    ->middleware('throttle:120,1')
    ->name('orders.track');

Route::get('/restaurants/featured', [RestaurantController::class, 'featured']);
Route::get('/restaurant/public-data', [RestaurantController::class, 'getPublicData']);

Route::post('/login', [UserController::class, 'login'])
    ->name('login');

// Forgotten password, for staff who saved an email on their account.
Route::post('/password/forgot', [PasswordResetController::class, 'sendResetLink'])
    ->middleware('throttle:5,1')
    ->name('password.forgot');

Route::post('/password/reset', [PasswordResetController::class, 'reset'])
    ->middleware('throttle:10,1')
    ->name('password.reset');

Route::post('/restaurant/orders/${branchId}', [OrderController::class, 'store']);

Route::middleware('auth:sanctum')->group(function () {

    Route::get('/dashboard/tables', [TableController::class, 'index'])
        ->middleware('plan.tables');

    Route::post('/logout', [UserController::class, 'logout'])
        ->name('logout');

    Route::post('tables/bulk', [TableController::class, 'setCount'])
        ->middleware('plan.tables');

    Route::get('/user', [UserController::class, 'currentUser'])->name('user');

    // Every staff member edits their own name, username and password (allowed on every plan).
    Route::put('/account', [UserController::class, 'updateOwnAccount'])->name('account.update');

    // Private-channel authorization for Reverb (rules in routes/channels.php). The dashboard calls
    // it through the Next.js proxy at /api/broadcasting/auth, which adds the Bearer token.
    Route::post('/broadcasting/auth', [BroadcastController::class, 'authenticate'])
        ->name('broadcasting.auth');

    Route::post('/users', [UserController::class, 'store']);

    Route::get('/dashboard/summary', [DashboardController::class, 'summary']);

    Route::get('/orders/get', [OrderController::class, 'getOrders']);

    Route::get('/orders/{order}', [OrderController::class, 'show']);

    Route::patch(
        '/orders/{order}',
        [OrderController::class, 'changeStatus']
    )->name('orders.status');

    Route::get('/users/all', [UserController::class, 'index']);

    Route::delete('users/{user}', [UserController::class, 'destroy']);
    Route::put('users/{user}', [UserController::class, 'update']);
});

Route::post('/restaurant', [RestaurantController::class, 'store'])
    ->name('restaurant.store');

Route::get('/restaurant', [RestaurantController::class, 'index'])
    ->name('restaurant.index');

Route::middleware([
    'auth:sanctum',
    'role:admin',
])->group(function () {
    Route::patch('/restaurant/availability', [RestaurantController::class, 'updateAvailability'])
        ->name('restaurant.availability');

    // Registered before /restaurant/{restaurant} so "discount-rounding" is not taken as an id.
    Route::get('/restaurant/discount-rounding', [RestaurantController::class, 'discountRounding'])
        ->name('restaurant.discount-rounding');

    Route::patch('/restaurant/discount-rounding', [RestaurantController::class, 'updateDiscountRounding'])
        ->name('restaurant.discount-rounding.update');

    // Registered before /restaurant/{restaurant} so "appearance" is not taken as an id.
    Route::get('/restaurant/appearance', [RestaurantController::class, 'appearance'])
        ->name('restaurant.appearance');

    Route::put('/restaurant/appearance', [RestaurantController::class, 'updateAppearance'])
        ->name('restaurant.appearance.update');

    Route::get('/restaurant/{restaurant}', [RestaurantController::class, 'show'])
        ->name('restaurant.show');

    Route::put('/restaurant/{restaurant}', [RestaurantController::class, 'update'])
        ->name('restaurant.update');

    Route::delete('/restaurant/{restaurant}', [RestaurantController::class, 'destroy'])
        ->name('restaurant.destroy');

});

Route::middleware([
    'auth:sanctum',
    'role:admin,branch_manager',
])->group(function () {

    // Before the resource routes, so "reorder" is not read as a category id.
    Route::put('/categories/reorder', [CategoryController::class, 'reorder'])
        ->name('categories.reorder');
    Route::apiResource('categories', CategoryController::class);
});

Route::get(
    '/t/{table}/menu',
    [TableController::class, 'resolveQr']
)->name('tables.menu');

Route::middleware([
    'auth:sanctum',
    'role:admin,branch_manager,employee',
    'plan.tables',
])->group(function () {

    Route::get(
        '/branches/{branchId}/tables',
        [TableController::class, 'index']
    )->name('tables.index');

    Route::post(
        '/branches/{branchId}/tables',
        [TableController::class, 'store']
    )->name('tables.store');

    Route::get(
        '/tables/{id}',
        [TableController::class, 'show']
    )->name('tables.show');

    Route::put(
        '/tables/{id}',
        [TableController::class, 'update']
    )->name('tables.update');

    Route::delete(
        '/tables/{id}',
        [TableController::class, 'destroy']
    )->name('tables.destroy');
});

Route::get(
    '/restaurants/{restaurantSlug}/branches',
    [BranchController::class, 'index']
)->name('branches.index');

Route::get(
    '/restaurant/{restaurant}/meals',
    [MealController::class, 'index']
)->name('meals.index');

Route::middleware('auth:sanctum')->group(function () {

    Route::get('/branches', [BranchController::class, 'authorizedBranch']);

    Route::get(
        '/meals/all',
        [MealController::class, 'index']
    );

    Route::post(
        '/branches',
        [BranchController::class, 'store']
    )->name('branches.store');

    // Delivery on/off for all of the restaurant's branches at once (restaurant admin).
    Route::patch(
        '/branches/delivery-availability',
        [BranchController::class, 'updateDeliveryForAll']
    )->name('branches.delivery-availability.all');

    // Delivery on/off for one branch (restaurant admin).
    Route::patch(
        '/branches/{branch}/delivery-availability',
        [BranchController::class, 'updateDelivery']
    )->name('branches.delivery-availability');

    Route::get(
        '/branches/{branch}',
        [BranchController::class, 'show']
    )->name('branches.show');

    Route::put(
        '/branches/{branch}',
        [BranchController::class, 'update']
    )->name('branches.update');

    Route::delete(
        '/branches/{branch}',
        [BranchController::class, 'destroy']
    )->name('branches.destroy');
});

Route::middleware('auth:sanctum')->group(function () {

    Route::post(
        '/meals',
        [MealController::class, 'store']
    )->name('meals.store');

    Route::put(
        '/meals/{meal}',
        [MealController::class, 'update']
    )->name('meals.update');

    Route::patch(
        '/meals/{meal}/availability',
        [MealController::class, 'updateAvailability']
    )->name('meals.availability');

    Route::delete(
        '/meals/{meal}',
        [MealController::class, 'destroy']
    )->name('meals.destroy');
});

Route::post(
    '/t/{table}/orders',
    [OrderController::class, 'storeDineIn']
)->name('orders.dine-in');

Route::get('/meals/{meal}', [MealController::class, 'show']);

Route::post(
    'branches/orders/{branch}',
    [OrderController::class, 'store']
)->name('orders.store');

Route::middleware([
    'auth:sanctum',
    'role:admin,branch_manager',
])->group(function () {

    Route::apiResource('discounts', DiscountController::class);

    Route::apiResource('promo-codes', PromoCodeController::class)
        ->parameters(['promo-codes' => 'promoCode']);

    Route::put(
        '/meals/{meal}/discount',
        [DiscountController::class, 'replaceMealDiscount']
    )->name('meals.discount.replace');

    Route::delete(
        '/meals/{meal}/discounts/{discount}',
        [DiscountController::class, 'removeMealDiscount']
    )->name('meals.discount.remove');
});

/*
| Delivery areas: the public list customers pick from, and each branch's settings (restaurant admin).
*/
Route::get(
    '/branches/{branch}/delivery-areas',
    [DeliveryAreaController::class, 'customerList']
)->name('branches.delivery-areas');

Route::middleware([
    'auth:sanctum',
    'role:admin',
])->group(function () {

    Route::get(
        '/branches/{branch}/delivery-settings',
        [DeliveryAreaController::class, 'branchSettings']
    )->name('branches.delivery-settings.index');

    // Saves all of the branch's area choices and prices at once.
    Route::put(
        '/branches/{branch}/delivery-settings',
        [DeliveryAreaController::class, 'replaceBranchSettings']
    )->name('branches.delivery-settings.update');
});

Route::post(
    '/restaurants/{restaurant}/orders/quote',
    [PromoCodeController::class, 'quote']
)->name('orders.quote');

/*
|--------------------------------------------------------------------------
| Platform admin
|--------------------------------------------------------------------------
| Platform-wide administration, separate from restaurant-level roles.
| Accounts are created only with `php artisan platform-admin:create`.
*/
Route::prefix('platform-admin')->name('platform-admin.')->group(function () {

    Route::post('/login', [PlatformAuthController::class, 'login'])
        ->middleware('throttle:5,1')
        ->name('login');

    Route::middleware(['auth:sanctum', 'platform.admin'])->group(function () {

        Route::get('/me', [PlatformAuthController::class, 'me'])->name('me');

        Route::post('/logout', [PlatformAuthController::class, 'logout'])->name('logout');

        Route::get('/stats', [PlatformRestaurantController::class, 'stats'])->name('stats');

        Route::get('/restaurants', [PlatformRestaurantController::class, 'index'])->name('restaurants.index');

        Route::post('/restaurants', [PlatformRestaurantController::class, 'store'])->name('restaurants.store');

        Route::get('/restaurants/{restaurant}', [PlatformRestaurantController::class, 'show'])->name('restaurants.show');

        Route::patch('/restaurants/{restaurant}', [PlatformRestaurantController::class, 'update'])->name('restaurants.update');

        Route::patch('/restaurants/{restaurant}/status', [PlatformRestaurantController::class, 'updateStatus'])->name('restaurants.status');

        Route::patch('/restaurants/{restaurant}/subscription', [PlatformRestaurantController::class, 'updateSubscription'])->name('restaurants.subscription');

        Route::post('/restaurants/{restaurant}/admin-password', [PlatformRestaurantController::class, 'resetAdminPassword'])->name('restaurants.admin-password');

        Route::delete('/restaurants/{restaurant}', [PlatformRestaurantController::class, 'destroy'])->name('restaurants.destroy');

        Route::get('/delivery-areas', [PlatformDeliveryAreaController::class, 'index'])->name('delivery-areas.index');

        Route::post('/delivery-areas', [PlatformDeliveryAreaController::class, 'store'])->name('delivery-areas.store');

        Route::patch('/delivery-areas/{deliveryArea}', [PlatformDeliveryAreaController::class, 'update'])->name('delivery-areas.update');

        Route::post('/delivery-areas/{deliveryArea}/move', [PlatformDeliveryAreaController::class, 'move'])->name('delivery-areas.move');

        Route::delete('/delivery-areas/{deliveryArea}', [PlatformDeliveryAreaController::class, 'destroy'])->name('delivery-areas.destroy');
    });
});
