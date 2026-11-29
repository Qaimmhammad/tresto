<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreOrderRequest extends FormRequest
{
    /**
     * Iraqi mobile number in local format, e.g. 07701234567.
     */
    public const IRAQI_MOBILE_PATTERN = '/^07[3-9]\d{8}$/';

    public function authorize(): bool
    {
        return true;
    }

    /**
     * Normalize delivery phone numbers to the local 07XXXXXXXXX format before validating,
     * so "+964 770 123 4567" and "0770-123-4567" are accepted and stored the same way.
     */
    protected function prepareForValidation(): void
    {
        $phoneNumber = $this->input('customer_phone_number');

        if (! $this->isDelivery() || ! is_string($phoneNumber)) {
            return;
        }

        $normalized = preg_replace('/[\s\-().]/', '', $phoneNumber);
        $normalized = preg_replace('/^(?:\+|00)?964(?=7)/', '0', $normalized);

        $this->merge(['customer_phone_number' => $normalized]);
    }

    public function messages(): array
    {
        return [
            'customer_phone_number.regex' => 'The phone number must be a valid Iraqi mobile number (07XXXXXXXXX).',
        ];
    }

    private function isDelivery(): bool
    {
        return $this->input('order_type') === 'delivery';
    }

    public function rules(): array
    {
        return [
            'order_type' => [
                'required',
                Rule::in([
                    'pickup',
                    'delivery',
                ]),
            ],

            'delivery_area_id' => [
                'required_if:order_type,delivery',
                'nullable',
                'ulid',
            ],

            'address' => [
                'required_if:order_type,delivery',
                'nullable',
                'string',
                'max:500',
            ],

            'customer_name' => [
                'required',
                'string',
                'max:100',
            ],

            'customer_phone_number' => [
                'required_if:order_type,delivery',
                'nullable',
                'string',
                'max:30',
                Rule::when($this->isDelivery(), ['regex:'.self::IRAQI_MOBILE_PATTERN]),
            ],

            'description' => [
                'nullable',
                'string',
                'max:1000',
            ],

            'promo_code' => [
                'nullable',
                'string',
                'max:50',
            ],

            'items' => [
                'required',
                'array',
                'min:1',
            ],

            'items.*.meal_id' => [
                'required',
                'ulid',
                'exists:meals,id',
            ],

            'items.*.quantity' => [
                'required',
                'integer',
                'min:1',
            ],

            'items.*.selected_options' => [
                'nullable',
                'array',
            ],

            'items.*.selected_options.*' => [
                'required',
                'array',
            ],

            'items.*.selected_options.*.name' => [
                'required',
                'string',
                'max:100',
            ],

            'items.*.selected_options.*.price' => [
                'required',
                'numeric',
                'min:0',
            ],
        ];
    }
}
