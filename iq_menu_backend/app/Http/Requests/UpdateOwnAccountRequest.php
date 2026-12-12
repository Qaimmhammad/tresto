<?php

namespace App\Http\Requests;

use App\Support\IraqiPhone;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Any signed-in staff member editing their own account (name, username, email, phone, password). Role, branch and restaurant are never
 * accepted here: only the restaurant admin can change those (PUT /users/{id}).
 */
class UpdateOwnAccountRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    protected function prepareForValidation(): void
    {
        if ($this->has('phone')) {
            $phone = IraqiPhone::normalize($this->input('phone'));
            $this->merge(['phone' => $phone === '' ? null : $phone]);
        }

        if ($this->has('email') && is_string($this->input('email'))) {
            $this->merge(['email' => mb_strtolower(trim($this->input('email'))) ?: null]);
        }
    }

    public function messages(): array
    {
        return [
            'phone.regex' => 'The phone number must be a valid Iraqi mobile number (07XXXXXXXXX).',
        ];
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'name' => ['sometimes', 'required', 'string', 'min:3', 'max:50'],
            'user_name' => [
                'sometimes',
                'required',
                'string',
                'min:3',
                'max:50',
                Rule::unique('users', 'user_name')->ignore($this->user()->id),
            ],
            // Used to reset a forgotten password; can be cleared.
            'email' => [
                'sometimes',
                'nullable',
                'string',
                'email',
                'max:255',
                Rule::unique('users', 'email')->ignore($this->user()->id),
            ],
            'phone' => ['sometimes', 'nullable', 'string', 'regex:'.IraqiPhone::PATTERN],
            'password' => ['sometimes', 'required', 'string', 'min:8', 'confirmed'],
            'current_password' => ['required_with:password', 'nullable', 'string', 'current_password:sanctum'],
        ];
    }
}
