<?php

namespace App\Http\Requests;

use App\Enums\BusinessType;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * The restaurant admin's identity and look: name, business type, logo, cover image, texts and colors.
 * The route is already limited to restaurant admins; the restaurant is always the admin's own.
 */
class UpdateRestaurantAppearanceRequest extends FormRequest
{
    private const HEX_COLOR = 'regex:/^#[0-9A-Fa-f]{6}$/';

    public function authorize(): bool
    {
        return $this->user()?->role === 'admin' && $this->user()->restaurant_id !== null;
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'min:3', 'max:50'],
            'business_type' => ['sometimes', 'required', Rule::enum(BusinessType::class)],
            'title' => ['required', 'string', 'max:100'],
            'subtitle' => ['nullable', 'string', 'max:200'],
            'primary_color' => ['required', 'string', self::HEX_COLOR],
            'secondary_color' => ['nullable', 'string', self::HEX_COLOR],
            // Restaurants created by the platform admin may have no logo yet, so it stays optional.
            'logo_url' => ['nullable', 'string', 'url', 'max:2048'],
            'hero_image_url' => ['nullable', 'string', 'url', 'max:2048'],
        ];
    }
}
