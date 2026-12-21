<?php

namespace App\Domains\Identity\Http\Requests\Admin;

use App\Domains\Identity\Enums\AdminPermission;
use App\Domains\Identity\Enums\StaffRole;
use App\Domains\Identity\Models\User;
use App\Support\PasswordPolicy;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class AdminAccountSaveRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        if ($this->has('bio')) {
            $bio = $this->input('bio');
            $this->merge([
                'bio' => is_string($bio) ? (trim($bio) === '' ? null : trim($bio)) : $bio,
            ]);
        }
    }

    public function authorize(): bool
    {
        return $this->user()?->can('manage-admin-accounts') ?? false;
    }

    /**
     * @return array<string, array<int, mixed>|string>
     */
    public function rules(): array
    {
        $user = $this->route('user');
        $emailRules = ['nullable', 'required_without:phone', 'email', 'max:191'];
        $phoneRules = ['nullable', 'required_without:email', 'string', 'max:20'];

        if ($user instanceof User) {
            $emailRules[] = Rule::unique('users', 'email')->ignore($user->getKey());
            $phoneRules[] = Rule::unique('users', 'phone')->ignore($user->getKey());
        } else {
            $emailRules[] = 'unique:users,email';
            $phoneRules[] = 'unique:users,phone';
        }

        $rules = [
            'name' => ['required', 'string', 'max:150'],
            'email' => $emailRules,
            'phone' => $phoneRules,
            'designation' => ['nullable', 'string', 'max:150'],
            'bio' => ['nullable', 'string', 'max:'.User::BIO_MAX_LENGTH],
            'role' => ['required', Rule::enum(StaffRole::class)],
            'permissions' => ['sometimes', 'array', 'max:'.count(AdminPermission::cases())],
            'permissions.*' => ['required', 'string', 'distinct', Rule::enum(AdminPermission::class)],
        ];

        if ($this->isMethod('post')) {
            $rules['password'] = PasswordPolicy::rules();
        }

        return $rules;
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if (
                $this->input('role') === StaffRole::SuperAdmin->value
                && $this->input('permissions', []) !== []
            ) {
                $validator->errors()->add(
                    'permissions',
                    __('admin.super_admin_permissions_not_assignable'),
                );
            }
        });
    }
}
