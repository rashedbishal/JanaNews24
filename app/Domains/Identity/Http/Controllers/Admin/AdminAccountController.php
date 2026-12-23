<?php

namespace App\Domains\Identity\Http\Controllers\Admin;

use App\Domains\Identity\Actions\ManageAdminAccounts;
use App\Domains\Identity\Enums\StaffRole;
use App\Domains\Identity\Http\Requests\Admin\AdminAccountSaveRequest;
use App\Domains\Identity\Http\Requests\Admin\AdminPasswordResetRequest;
use App\Domains\Identity\Models\User;
use App\Support\PasswordPolicy;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;
use UnexpectedValueException;

class AdminAccountController
{
    public function index(ManageAdminAccounts $manager): Response
    {
        $admins = User::query()
            ->orderBy('name')
            ->get()
            ->map(fn (User $user): array => [
                'id' => (int) $user->getKey(),
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'designation' => $user->designation,
                'bio' => $user->bio,
                'role' => $user->role->value,
                'is_active' => $user->is_active,
                'email_verified' => $user->hasVerifiedEmail() || $user->email === null,
                'permissions' => $manager->storedPermissions($user),
                'last_login_at' => $user->last_login_at?->toIso8601String(),
            ])->values();

        return Inertia::render('admin/admin-users/index', [
            'admins' => $admins,
        ]);
    }

    public function create(ManageAdminAccounts $manager): Response
    {
        return Inertia::render('admin/admin-users/create', $this->formOptions($manager));
    }

    public function store(AdminAccountSaveRequest $request, ManageAdminAccounts $manager): RedirectResponse
    {
        $data = $request->validated();
        $admin = $manager->create(
            (string) $data['name'],
            isset($data['email']) ? (string) $data['email'] : null,
            isset($data['phone']) ? (string) $data['phone'] : null,
            isset($data['designation']) ? (string) $data['designation'] : null,
            isset($data['bio']) ? (string) $data['bio'] : null,
            (string) $data['password'],
            StaffRole::from((string) $data['role']),
            $this->permissionValues($data['permissions'] ?? []),
        );

        return to_route('admin.admin-users.edit', $admin)
            ->with('success', __('admin.accounts.created'));
    }

    public function edit(User $user, ManageAdminAccounts $manager): Response
    {
        return Inertia::render('admin/admin-users/edit', [
            ...$this->formOptions($manager),
            'admin' => [
                'id' => (int) $user->getKey(),
                'name' => $user->name,
                'email' => $user->email,
                'phone' => $user->phone,
                'designation' => $user->designation,
                'bio' => $user->bio,
                'role' => $user->role->value,
                'is_active' => $user->is_active,
                'email_verified' => $user->hasVerifiedEmail() || $user->email === null,
                'permissions' => $manager->storedPermissions($user),
                'last_login_at' => $user->last_login_at?->toIso8601String(),
            ],
        ]);
    }

    public function update(
        AdminAccountSaveRequest $request,
        User $user,
        ManageAdminAccounts $manager,
    ): RedirectResponse {
        $data = $request->validated();
        $manager->update(
            $user,
            (string) $data['name'],
            isset($data['email']) ? (string) $data['email'] : null,
            isset($data['phone']) ? (string) $data['phone'] : null,
            isset($data['designation']) ? (string) $data['designation'] : null,
            isset($data['bio']) ? (string) $data['bio'] : null,
            StaffRole::from((string) $data['role']),
            $this->permissionValues($data['permissions'] ?? []),
        );

        return to_route('admin.admin-users.edit', $user)
            ->with('success', __('admin.accounts.updated'));
    }

    public function activate(User $user, ManageAdminAccounts $manager): RedirectResponse
    {
        $manager->setActive($user, true);

        return back()->with('success', __('admin.accounts.activated'));
    }

    public function deactivate(User $user, ManageAdminAccounts $manager): RedirectResponse
    {
        $manager->setActive($user, false);

        return back()->with('success', __('admin.accounts.deactivated'));
    }

    public function destroy(User $user, ManageAdminAccounts $manager): RedirectResponse
    {
        $manager->delete($user);

        return to_route('admin.admin-users.index')
            ->with('success', __('admin.accounts.deleted'));
    }

    public function resetPassword(
        AdminPasswordResetRequest $request,
        User $user,
        ManageAdminAccounts $manager,
    ): RedirectResponse {
        $manager->resetPassword($user, (string) $request->validated('password'));

        return back()->with('success', __('admin.accounts.password_reset'));
    }

    /**
     * @return array{
     *     roles: list<array{value: string, translation_key: string}>,
     *     permissions: list<array{value: string, module: string, translation_key: string, sensitive: bool, requires: list<string>}>,
     *     passwordRules: array{minLength:int,requireLetters:bool,requireMixedCase:bool,requireNumbers:bool,requireSymbols:bool,uncompromised:bool},
     *     bioMaxLength: int
     * }
     */
    private function formOptions(ManageAdminAccounts $manager): array
    {
        return [
            'roles' => array_map(
                static fn (StaffRole $role): array => [
                    'value' => $role->value,
                    'translation_key' => 'roles.'.$role->value,
                ],
                StaffRole::cases(),
            ),
            'permissions' => $manager->permissionCatalogue(),
            'passwordRules' => PasswordPolicy::describe(),
            'bioMaxLength' => User::BIO_MAX_LENGTH,
        ];
    }

    /**
     * @return list<string>
     */
    private function permissionValues(mixed $permissions): array
    {
        if (! is_array($permissions)) {
            throw new UnexpectedValueException('Validated admin permissions must be an array.');
        }

        $values = [];

        foreach ($permissions as $permission) {
            if (! is_string($permission)) {
                throw new UnexpectedValueException('Validated admin permissions must contain strings.');
            }

            $values[] = $permission;
        }

        return $values;
    }
}
