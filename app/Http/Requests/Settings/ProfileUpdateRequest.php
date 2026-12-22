<?php

namespace App\Http\Requests\Settings;

use App\Domains\Identity\Models\User;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class ProfileUpdateRequest extends FormRequest
{
    /**
     * Prepare the data for validation.
     */
    protected function prepareForValidation(): void
    {
        if (config('fortify.lowercase_usernames') && is_string($this->input('email'))) {
            $this->merge(['email' => Str::lower($this->input('email'))]);
        }

        if ($this->has('bio')) {
            $bio = $this->input('bio');
            $this->merge([
                'bio' => is_string($bio) ? (trim($bio) === '' ? null : trim($bio)) : $bio,
            ]);
        }
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $userId = (int) $this->user()->getAuthIdentifier();

        return [
            'name' => ['required', 'string', 'max:150'],
            'email' => ['nullable', 'string', 'email', 'max:191', Rule::unique(User::class)->ignore($userId)],
            'phone' => ['nullable', 'string', 'max:20', Rule::unique(User::class)->ignore($userId)],
            'designation' => ['nullable', 'string', 'max:150'],
            'bio' => ['nullable', 'string', 'max:'.User::BIO_MAX_LENGTH],
        ];
    }

    protected function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if (blank($this->input('email')) && blank($this->input('phone'))) {
                $validator->errors()->add('email', __('requests.staff_profile.email_or_phone_required'));
            }
        });
    }
}
