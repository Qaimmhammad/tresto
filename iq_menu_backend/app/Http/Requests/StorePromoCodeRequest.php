<?php

namespace App\Http\Requests;

use App\Models\PromoCode;
use App\Services\DiscountCalculator;
use App\Rules\OrderTypes;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/**
 * Used for both creating (POST, fields required) and updating (PUT/PATCH, fields optional) a promo code.
 */
class StorePromoCodeRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if (is_string($this->input('code'))) {
            $this->merge([
                'code' => PromoCode::normalizeCode($this->input('code')),
            ]);
        }
    }

    public function rules(): array
    {
        $presence = $this->isMethod('POST') ? 'required' : 'sometimes';

        /** @var PromoCode|null $promoCode */
        $promoCode = $this->route('promoCode');

        return [
            'code' => [
                $presence,
                'string',
                'min:3',
                'max:50',
                'regex:/^[A-Z0-9_-]+$/',
                Rule::unique('promo_codes', 'code')
                    ->where('restaurant_id', $this->user()->restaurant_id)
                    ->ignore($promoCode?->id),
            ],

            'type' => [$presence, Rule::in(DiscountCalculator::TYPES)],

            'value' => [$presence, 'integer', 'min:1'],

            'max_discount_amount' => ['sometimes', 'nullable', 'integer', 'min:1'],

            'min_order_amount' => ['sometimes', 'nullable', 'integer', 'min:0'],

            'usage_limit' => ['sometimes', 'nullable', 'integer', 'min:1'],

            'usage_limit_per_customer' => ['sometimes', 'nullable', 'integer', 'min:1'],

            'expires_at' => ['sometimes', 'nullable', 'date'],

            'is_active' => ['sometimes', 'boolean'],

            'order_types' => ['sometimes', new OrderTypes],
        ];
    }

    /**
     * Cross-field checks against the effective values (request merged with the existing promo code).
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                /** @var PromoCode|null $existing */
                $existing = $this->route('promoCode');

                $type = $this->input('type', $existing?->type);
                $value = (int) $this->input('value', $existing?->value);
                $maxDiscountAmount = $this->has('max_discount_amount')
                    ? $this->input('max_discount_amount')
                    : $existing?->max_discount_amount;

                if ($type === DiscountCalculator::TYPE_PERCENTAGE && $value > 100) {
                    $validator->errors()->add('value', 'A percentage discount cannot exceed 100.');
                }

                if ($type === DiscountCalculator::TYPE_FIXED && $maxDiscountAmount !== null) {
                    $validator->errors()->add('max_discount_amount', 'A maximum discount amount is only allowed for percentage discounts.');
                }
            },
        ];
    }

    public function messages(): array
    {
        return [
            'code.regex' => 'The code may only contain letters, numbers, dashes and underscores.',
        ];
    }
}
