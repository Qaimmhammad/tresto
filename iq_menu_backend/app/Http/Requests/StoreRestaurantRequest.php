<?php

namespace App\Http\Requests;

use App\Enums\BusinessType;
use App\Support\IraqiPhone;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreRestaurantRequest extends FormRequest
{
    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Store the owner's phone as 07XXXXXXXXX and the email in lower case, whatever the format typed.
     */
    protected function prepareForValidation(): void
    {
        $admin = $this->input('admin');

        if (! is_array($admin)) {
            return;
        }

        if (array_key_exists('phone', $admin)) {
            $admin['phone'] = IraqiPhone::normalize($admin['phone']);
        }

        if (isset($admin['email']) && is_string($admin['email'])) {
            $admin['email'] = mb_strtolower(trim($admin['email'])) ?: null;
        }

        $this->merge(['admin' => $admin]);
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function messages(): array
    {
        return [
            'admin.phone.regex' => 'The phone number must be a valid Iraqi mobile number (07XXXXXXXXX).',
        ];
    }

    public function rules(): array
    {
        return [

            /*
            |--------------------------------------------------------------------------
            | Restaurant
            |--------------------------------------------------------------------------
            */

            'restaurant' => [
                'required',
                'array',
            ],

            'restaurant.name' => [
                'required',
                'string',
                'min:3',
                'max:50',
            ],

            'restaurant.business_type' => [
                'sometimes',
                'required',
                Rule::enum(BusinessType::class),
            ],

            /*
            |--------------------------------------------------------------------------
            | Admin
            |--------------------------------------------------------------------------
            */

            'admin' => [
                'required',
                'array',
            ],

            'admin.name' => [
                'string',
                'required',
            ],

            'admin.user_name' => [
                'required',
                'string',
                'unique:users,user_name',
            ],

            'admin.password' => [
                'required',
                'string',
                'min:6',
            ],

            // So the platform can reach the owner (support, renewals).
            'admin.phone' => [
                'required',
                'string',
                'regex:'.IraqiPhone::PATTERN,
            ],

            // Optional, but without it a forgotten password can only be reset by support.
            'admin.email' => [
                'nullable',
                'string',
                'email',
                'max:255',
                'unique:users,email',
            ],

            'settings' => [
                'required',
                'array',
            ],

            // Optional: the menu shows the restaurant's initial until a logo is added.
            'settings.logo_url' => [
                'nullable',
                'string',
            ],

            'settings.title' => [
                'required',
                'string',
            ],

            'settings.subtitle' => [
                'nullable',
                'string',
            ],

            'settings.primary_color' => [
                'required',
                'string',
            ],

            'settings.secondary_color' => [
                'nullable',
                'string',
            ],

            'settings.hero_image_url' => [
                'nullable',
                'string',
            ],
        ];
    }
}
