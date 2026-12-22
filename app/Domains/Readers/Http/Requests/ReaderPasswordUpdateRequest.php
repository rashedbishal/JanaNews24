<?php

namespace App\Domains\Readers\Http\Requests;

use App\Domains\Readers\Models\Reader;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\Password;

class ReaderPasswordUpdateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user('reader') instanceof Reader;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'current_password' => ['required', 'current_password:reader'],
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
            'current_password.required' => __('requests.reader_password.current_required'),
            'current_password.current_password' => __('requests.reader_password.current_invalid'),
            'password.required' => __('requests.reader_password.password_required'),
            'password.confirmed' => __('requests.reader_password.password_confirmed'),
            'password_confirmation.required' => __('requests.reader_password.confirmation_required'),
        ];
    }
}
