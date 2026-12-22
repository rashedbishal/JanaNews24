<?php

namespace App\Domains\Identity\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Identity\Enums\AdminPermission;
use App\Domains\Identity\Enums\StaffRole;
use App\Domains\Identity\Models\User;
use App\Domains\Identity\Services\StaffSessionRevoker;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ManageAdminAccounts
{
    public function __construct(
        private readonly AuditLogger $auditLogger,
        private readonly StaffSessionRevoker $sessionRevoker,
    ) {}

    /**
     * @param  list<string>  $permissions
     */
    public function create(
        string $name,
        ?string $email,
        ?string $phone,
        ?string $designation,
        ?string $bio,
        string $password,
        StaffRole $role,
        array $permissions,
    ): User {
        $permissions = $this->normalizePermissions($permissions);

        if ($role === StaffRole::SuperAdmin && $permissions !== []) {
            throw ValidationException::withMessages([
                'permissions' => __('admin.super_admin_permissions_not_assignable'),
            ]);
        }

        return DB::transaction(function () use (
            $name,
            $email,
            $phone,
            $designation,
            $bio,
            $password,
            $role,
            $permissions,
        ): User {
            $user = User::query()->create([
                'name' => $name,
                'email' => $email,
                'phone' => $phone,
                'designation' => $designation,
                'bio' => $bio,
                'password' => $password,
                'is_active' => true,
            ]);
            $user->role = $role;

            if ($email !== null) {
                $user->markEmailAsVerified();
            } else {
                $user->save();
            }

            if ($role === StaffRole::Admin) {
                $this->replacePermissions($user, $permissions);
            }

            $this->auditLogger->log('admin.created', $user, null, [
                ...$this->accountSnapshot($user),
                'permissions' => $role === StaffRole::Admin ? $permissions : [],
            ]);

            return $user;
        });
    }

    /**
     * @param  list<string>  $permissions
     */
    public function update(
        User $target,
        string $name,
        ?string $email,
        ?string $phone,
        ?string $designation,
        ?string $bio,
        StaffRole $role,
        array $permissions,
    ): User {
        $permissions = $this->normalizePermissions($permissions);

        if ($role === StaffRole::SuperAdmin && $permissions !== []) {
            throw ValidationException::withMessages([
                'permissions' => __('admin.super_admin_permissions_not_assignable'),
            ]);
        }

        return DB::transaction(function () use (
            $target,
            $name,
            $email,
            $phone,
            $designation,
            $bio,
            $role,
            $permissions,
        ): User {
            $activeSuperAdmins = $this->lockActiveSuperAdmins();
            $user = User::query()->whereKey($target->getKey())->lockForUpdate()->firstOrFail();
            $oldAccount = $this->accountSnapshot($user);
            $oldPermissions = $this->storedPermissions($user);
            $emailChanged = $user->email !== $email;

            if (
                $user->role === StaffRole::SuperAdmin
                && $user->is_active
                && $role !== StaffRole::SuperAdmin
                && $activeSuperAdmins->count() <= 1
            ) {
                throw ValidationException::withMessages([
                    'role' => __('admin.last_super_admin_required'),
                ]);
            }

            $user->name = $name;
            $user->email = $email;
            $user->phone = $phone;
            $user->designation = $designation;
            $user->bio = $bio;
            $user->role = $role;

            if ($emailChanged) {
                $user->email_verified_at = null;
            }

            $user->save();

            if ($role === StaffRole::Admin) {
                $this->replacePermissions($user, $permissions);
            } else {
                $this->replacePermissions($user, []);
                $permissions = [];
            }

            $newAccount = $this->accountSnapshot($user);

            if ($oldAccount !== $newAccount) {
                $this->auditLogger->log('admin.updated', $user, $oldAccount, $newAccount);
            }

            if ($oldPermissions !== $permissions) {
                $this->auditLogger->log(
                    'admin.permissions_changed',
                    $user,
                    ['permissions' => $oldPermissions],
                    ['permissions' => $permissions],
                );
            }

            if ($emailChanged && $user->email !== null) {
                DB::afterCommit(static function () use ($user): void {
                    $user->sendEmailVerificationNotification();
                });
            }

            return $user;
        });
    }

    public function setActive(User $target, bool $isActive): User
    {
        return DB::transaction(function () use ($target, $isActive): User {
            $activeSuperAdmins = $this->lockActiveSuperAdmins();
            $user = User::query()->whereKey($target->getKey())->lockForUpdate()->firstOrFail();

            if ($user->is_active === $isActive) {
                return $user;
            }

            if (
                ! $isActive
                && $user->role === StaffRole::SuperAdmin
                && $activeSuperAdmins->count() <= 1
            ) {
                throw ValidationException::withMessages([
                    'account' => __('admin.last_super_admin_required'),
                ]);
            }

            $old = ['is_active' => $user->is_active];
            $user->is_active = $isActive;
            $user->save();

            $this->auditLogger->log(
                $isActive ? 'admin.activated' : 'admin.deactivated',
                $user,
                $old,
                ['is_active' => $user->is_active],
            );

            if (! $isActive) {
                $this->sessionRevoker->revoke((int) $user->getKey());
            }

            return $user;
        });
    }

    public function delete(User $target): void
    {
        DB::transaction(function () use ($target): void {
            $activeSuperAdmins = $this->lockActiveSuperAdmins();
            $user = User::query()->whereKey($target->getKey())->lockForUpdate()->firstOrFail();

            if (
                $user->role === StaffRole::SuperAdmin
                && $user->is_active
                && $activeSuperAdmins->count() <= 1
            ) {
                throw ValidationException::withMessages([
                    'account' => __('admin.last_super_admin_required'),
                ]);
            }

            $snapshot = [
                ...$this->accountSnapshot($user),
                'permissions' => $this->storedPermissions($user),
            ];
            DB::table('user_permissions')->where('user_id', $user->getKey())->delete();
            $user->delete();

            $this->auditLogger->log('admin.deleted', $user, $snapshot, null);
            $this->sessionRevoker->revoke((int) $user->getKey());
        });
    }

    public function resetPassword(User $target, string $password): void
    {
        DB::transaction(function () use ($target, $password): void {
            $user = User::query()->whereKey($target->getKey())->lockForUpdate()->firstOrFail();
            $user->password = $password;
            $user->save();

            $this->auditLogger->log('admin.password_reset', $user, null, [
                'reset_at' => now()->toIso8601String(),
            ]);
            $this->sessionRevoker->revoke((int) $user->getKey());
        });
    }

    /**
     * @return list<array{value: string, module: string, translation_key: string, sensitive: bool, requires: list<string>}>
     */
    public function permissionCatalogue(): array
    {
        return array_values(array_map(
            static fn (AdminPermission $permission): array => [
                'value' => $permission->value,
                'module' => $permission->module(),
                'translation_key' => $permission->translationKey(),
                'sensitive' => $permission->isSensitive(),
                'requires' => array_map(
                    static fn (AdminPermission $required): string => $required->value,
                    $permission->requires(),
                ),
            ],
            AdminPermission::cases(),
        ));
    }

    /**
     * @return list<string>
     */
    public function storedPermissions(User $user): array
    {
        $values = DB::table('user_permissions')
            ->where('user_id', $user->getKey())
            ->orderBy('permission')
            ->pluck('permission')
            ->filter(static fn (mixed $permission): bool => is_string($permission))
            ->values()
            ->all();

        return array_values($values);
    }

    /**
     * @param  list<string>  $permissions
     * @return list<string>
     */
    private function normalizePermissions(array $permissions): array
    {
        $normalized = [];

        foreach ($permissions as $permission) {
            if (AdminPermission::tryFrom($permission) === null) {
                throw ValidationException::withMessages([
                    'permissions' => __('admin.invalid_permission'),
                ]);
            }

            $normalized[$permission] = $permission;
        }

        return AdminPermission::withDependencies(array_values($normalized));
    }

    /**
     * @param  list<string>  $permissions
     */
    private function replacePermissions(User $user, array $permissions): void
    {
        DB::table('user_permissions')->where('user_id', $user->getKey())->delete();

        if ($permissions === []) {
            return;
        }

        $createdAt = now();
        $rows = array_map(
            static fn (string $permission): array => [
                'user_id' => $user->getKey(),
                'permission' => $permission,
                'created_at' => $createdAt,
            ],
            $permissions,
        );

        DB::table('user_permissions')->insert($rows);
    }

    /**
     * @return Collection<int, \stdClass>
     */
    private function lockActiveSuperAdmins(): Collection
    {
        return DB::table('users')
            ->where('role', StaffRole::SuperAdmin->value)
            ->where('is_active', true)
            ->whereNull('deleted_at')
            ->orderBy('id')
            ->lockForUpdate()
            ->get(['id']);
    }

    /**
     * @return array{name: string, email: string|null, phone: string|null, designation: string|null, bio: string|null, role: string, is_active: bool}
     */
    private function accountSnapshot(User $user): array
    {
        return [
            'name' => $user->name,
            'email' => $user->email,
            'phone' => $user->phone,
            'designation' => $user->designation,
            'bio' => $user->bio,
            'role' => $user->role->value,
            'is_active' => $user->is_active,
        ];
    }
}
