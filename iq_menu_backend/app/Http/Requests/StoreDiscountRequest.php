<?php

namespace App\Http\Requests;

use App\Models\Discount;
use App\Rules\OrderTypes;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Carbon;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

/**
 * Used for both creating (POST, fields required) and updating (PUT/PATCH, fields optional) a discount.
 */
class StoreDiscountRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $presence = $this->isMethod('POST') ? 'required' : 'sometimes';

        return [
            'name' => [$presence, 'string', 'min:2', 'max:100'],

            'type' => [$presence, Rule::in([Discount::TYPE_PERCENTAGE, Discount::TYPE_FIXED])],

            'value' => [$presence, 'integer', 'min:1'],

            'max_discount_amount' => ['sometimes', 'nullable', 'integer', 'min:1'],

            'starts_at' => ['sometimes', 'nullable', 'date'],

            'ends_at' => ['sometimes', 'nullable', 'date'],

            'is_active' => ['sometimes', 'boolean'],

            'order_types' => ['sometimes', new OrderTypes],

            'meal_ids' => ['sometimes', 'array'],

            'meal_ids.*' => [
                'required',
                'ulid',
                'distinct',
                Rule::exists('meals', 'id')->where('restaurant_id', $this->user()->restaurant_id),
            ],
        ];
    }

    /**
     * Cross-field checks against the effective values (request merged with the existing discount).
     */
    public function after(): array
    {
        return [
            function (Validator $validator): void {
                if ($validator->errors()->isNotEmpty()) {
                    return;
                }

                /** @var Discount|null $existing */
                $existing = $this->route('discount');

                $type = $this->input('type', $existing?->type);
                $value = (int) $this->input('value', $existing?->value);
                $maxDiscountAmount = $this->has('max_discount_amount')
                    ? $this->input('max_discount_amount')
                    : $existing?->max_discount_amount;

                if ($type === Discount::TYPE_PERCENTAGE && $value > 100) {
                    $validator->errors()->add('value', 'A percentage discount cannot exceed 100.');
                }

                if ($type === Discount::TYPE_FIXED && $maxDiscountAmount !== null) {
                    $validator->errors()->add('max_discount_amount', 'A maximum discount amount is only allowed for percentage discounts.');
                }

                $startsAt = $this->has('starts_at') ? $this->input('starts_at') : $existing?->starts_at;
                $endsAt = $this->has('ends_at') ? $this->input('ends_at') : $existing?->ends_at;

                if ($startsAt !== null && $endsAt !== null && Carbon::parse($endsAt)->lt(Carbon::parse($startsAt))) {
                    $validator->errors()->add('ends_at', 'The end date must be after the start date.');
                }
            },
        ];
    }
}
