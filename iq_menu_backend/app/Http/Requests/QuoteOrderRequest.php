<?php

namespace App\Http\Requests;

use App\Enums\OrderType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Price preview for a cart (meal discounts + optional promo code) without creating an order.
 */
class QuoteOrderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'promo_code' => ['nullable', 'string', 'max:50'],

            'customer_phone_number' => ['nullable', 'string', 'max:30'],

            // Optional: meal discounts and promo codes limited to some order types only apply when it is given.
            'order_type' => ['nullable', Rule::enum(OrderType::class)],

            // Optional: include the delivery fee for this branch + area in the quote.
            'branch_id' => ['nullable', 'ulid', 'required_with:delivery_area_id'],

            'delivery_area_id' => ['nullable', 'ulid'],

            'items' => ['required', 'array', 'min:1'],

            'items.*.meal_id' => ['required', 'ulid'],

            'items.*.quantity' => ['required', 'integer', 'min:1'],

            'items.*.selected_options' => ['nullable', 'array'],

            'items.*.selected_options.*' => ['required', 'array'],

            'items.*.selected_options.*.name' => ['required', 'string', 'max:100'],
        ];
    }
}
