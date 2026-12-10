<?php

namespace App\Domains\Identity\Http\Requests\Admin;

use App\Domains\Identity\Models\User;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Contracts\Validation\Validator;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class UpdateUserRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        if (is_string($this->input('email'))) {
            $this->merge(['email' => Str::lower($this->input('email'))]);
        }
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        /** @var User $user */
        $user = $this->route('user');

        return [
            'name' => ['required', 'string', 'max:150'],
            'email' => ['nullable', 'email', 'max:191', Rule::unique(User::class)->ignore($user)],
            'phone' => ['nullable', 'string', 'max:20', Rule::unique(User::class)->ignore($user)],
            'designation' => ['nullable', 'string', 'max:150'],
            'bio' => ['nullable', 'string'],
            'password' => ['nullable', Password::defaults(), 'confirmed'],
            'roles_submitted' => ['required', 'accepted'],
            'roles' => ['sometimes', 'array'],
            'roles.*' => ['integer', 'distinct', 'exists:roles,id'],
        ];
    }

    protected function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if (blank($this->input('email')) && blank($this->input('phone'))) {
                $validator->errors()->add('email', 'ইমেইল অথবা ফোন নম্বর দিতে হবে।');
            }
        });
    }
}
