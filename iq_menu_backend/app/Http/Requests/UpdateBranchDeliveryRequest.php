<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Only the delivery switch, for one branch or for all of the restaurant's branches.
 */
class UpdateBranchDeliveryRequest extends FormRequest
{
    /**
     * Who may change it is decided by the branch policy in the controller.
     */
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
            'delivery_available' => ['required', 'boolean'],
        ];
    }
}
