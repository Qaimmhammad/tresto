<?php

namespace App\Http\Requests;

use App\Support\IraqiPhone;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreOrderRequest extends FormRequest
{
    /**
     * Iraqi mobile number in local format, e.g. 07701234567.
     */
    public const IRAQI_MOBILE_PATTERN = IraqiPhone::PATTERN;

    public function authorize(): bool
    {
        return true;
    }

    /**
     * Normalize pickup and delivery phone numbers to the local 07XXXXXXXXX format before validating,
     * so "+964 770 123 4567" and "0770-123-4567" are accepted and stored the same way.
     */
    protected function prepareForValidation(): void
    {
        $phoneNumber = $this->input('customer_phone_number');

        if (! $this->requiresPhone() || ! is_string($phoneNumber)) {
            return;
        }

        $this->merge(['customer_phone_number' => IraqiPhone::normalize($phoneNumber)]);
    }

    public function messages(): array
    {
        return [
            'customer_phone_number.regex' => 'The phone number must be a valid Iraqi mobile number (07XXXXXXXXX).',
        ];
    }

    /**
     * The restaurant must be able to reach the customer for every pickup and delivery order.
     */
    private function requiresPhone(): bool
    {
        return in_array($this->input('order_type'), ['pickup', 'delivery'], true);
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
                'required_if:order_type,pickup,delivery',
                'nullable',
                'string',
                'max:30',
                Rule::when($this->requiresPhone(), ['regex:'.self::IRAQI_MOBILE_PATTERN]),
            ],

            'arrival_minutes' => [
                'nullable',
                'integer',
                'min:1',
                'max:240',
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
