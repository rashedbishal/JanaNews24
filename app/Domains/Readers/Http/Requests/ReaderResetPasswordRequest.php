<?php

namespace App\Domains\Readers\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;

class ReaderResetPasswordRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        if (is_string($this->input('email'))) {
            $this->merge(['email' => Str::lower(trim($this->input('email')))]);
        }
    }

    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'token' => ['required', 'string'],
            'email' => ['required', 'string', 'email', 'max:191'],
            'password' => ['required', 'confirmed', Password::defaults()],
            'password_confirmation' => ['required', 'string'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'token.required' => __('requests.reader_reset_password.token_required'),
            'email.required' => __('requests.reader_reset_password.email_required'),
            'email.email' => __('requests.reader_reset_password.email_invalid'),
            'password.required' => __('requests.reader_reset_password.password_required'),
            'password.confirmed' => __('requests.reader_reset_password.password_confirmed'),
            'password_confirmation.required' => __('requests.reader_reset_password.confirmation_required'),
        ];
    }
}
