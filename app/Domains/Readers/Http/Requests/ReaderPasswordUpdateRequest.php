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
            'current_password.required' => 'বর্তমান পাসওয়ার্ড লিখুন।',
            'current_password.current_password' => 'বর্তমান পাসওয়ার্ড সঠিক নয়।',
            'password.required' => 'নতুন পাসওয়ার্ড লিখুন।',
            'password.confirmed' => 'দুটি পাসওয়ার্ড মিলছে না।',
            'password_confirmation.required' => 'নতুন পাসওয়ার্ড নিশ্চিত করুন।',
        ];
    }
}
