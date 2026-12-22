<?php

namespace App\Domains\Readers\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;

class ReaderRegisterRequest extends FormRequest
{
    public const NAME_MAX = 150;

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
            'name' => ['required', 'string', 'max:'.self::NAME_MAX],
            'email' => ['required', 'string', 'email', 'max:191', 'unique:readers,email'],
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
            'name.required' => __('requests.reader_register.name_required'),
            'name.max' => __('requests.reader_register.name_max', ['max' => self::NAME_MAX]),
            'email.required' => __('requests.reader_register.email_required'),
            'email.email' => __('requests.reader_register.email_invalid'),
            'email.unique' => __('requests.reader_register.email_unique'),
            'password.required' => __('requests.reader_register.password_required'),
            'password.confirmed' => __('requests.reader_register.password_confirmed'),
            'password_confirmation.required' => __('requests.reader_register.confirmation_required'),
        ];
    }
}
