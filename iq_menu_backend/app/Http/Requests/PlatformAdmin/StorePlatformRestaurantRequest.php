<?php

namespace App\Http\Requests\PlatformAdmin;

use App\Enums\BusinessType;
use App\Enums\RestaurantStatus;
use App\Enums\SubscriptionType;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Platform admin creates a restaurant with its first admin account.
 * Access is enforced by the platform.admin middleware.
 */
class StorePlatformRestaurantRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'restaurant' => ['required', 'array'],
            'restaurant.name' => ['required', 'string', 'min:3', 'max:50'],
            'restaurant.business_type' => ['sometimes', 'required', Rule::enum(BusinessType::class)],
            'restaurant.subscription_type' => ['sometimes', 'required', Rule::enum(SubscriptionType::class)],
            'restaurant.status' => ['sometimes', 'required', Rule::enum(RestaurantStatus::class)],

            'admin' => ['required', 'array'],
            'admin.name' => ['required', 'string', 'min:3', 'max:50'],
            'admin.user_name' => ['required', 'string', 'min:3', 'max:50', 'unique:users,user_name'],
            // Left empty, a strong password is generated and returned once.
            'admin.password' => ['nullable', 'string', 'min:8', 'max:255'],

            'settings' => ['sometimes', 'array'],
            'settings.title' => ['nullable', 'string', 'max:255'],
            'settings.subtitle' => ['nullable', 'string', 'max:255'],
            'settings.primary_color' => ['nullable', 'string', 'max:20'],
            'settings.secondary_color' => ['nullable', 'string', 'max:20'],
            'settings.logo_url' => ['nullable', 'string', 'max:2048'],
        ];
    }
}
