<?php

namespace App\Services;

use App\Models\Restaurant;
use App\Models\RestaurantSetting;
use App\Models\User;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

/**
 * Creates a restaurant together with its admin account and settings.
 * Used by public self-registration and by platform admins.
 */
class RestaurantRegistrationService
{
    /**
     * @param  array{name: string, business_type?: string}  $restaurantData
     * @param  array{name: string, user_name: string, password: string, email?: string|null, phone?: string|null}  $adminData
     * @param  array<string, mixed>  $settingsData
     * @return array{restaurant: Restaurant, admin: User, settings: RestaurantSetting}
     */
    public function register(array $restaurantData, array $adminData, array $settingsData): array
    {
        return DB::transaction(function () use ($restaurantData, $adminData, $settingsData) {
            // Only the restaurant's own descriptive fields come from the request. Platform-level
            // fields (status, subscription_type) and the open/close switch keep their defaults.
            $restaurant = Restaurant::create([
                ...Arr::only($restaurantData, ['name', 'business_type']),
                'slug' => Restaurant::generateUniqueSlug($restaurantData['name']),
            ]);

            $admin = User::create([
                'name' => $adminData['name'],
                'user_name' => $adminData['user_name'],
                'email' => $adminData['email'] ?? null,
                'phone' => $adminData['phone'] ?? null,
                'password' => Hash::make($adminData['password']),
                'role' => 'admin',
                'restaurant_id' => $restaurant->id,
                'branch_id' => null,
            ]);

            $settings = RestaurantSetting::create([
                ...Arr::only($settingsData, [
                    'logo_url', 'primary_color', 'secondary_color', 'title', 'subtitle', 'hero_image_url',
                ]),
                // logo_url is NOT NULL in the schema; an empty string means "no logo yet".
                'logo_url' => $settingsData['logo_url'] ?? '',
                'restaurant_id' => $restaurant->id,
            ]);

            return [
                'restaurant' => $restaurant->refresh(),
                'admin' => $admin,
                'settings' => $settings,
            ];
        });
    }
}
