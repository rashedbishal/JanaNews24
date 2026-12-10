<?php

namespace App\Domains\Identity\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Identity\Models\Permission;
use App\Domains\Identity\Models\Role;
use App\Domains\Identity\Services\PermissionResolver;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class UpdateRolePermissions
{
    /**
     * @param  list<int|string>  $permissionIds
     */
    public function handle(Role $role, array $permissionIds): void
    {
        $permissionIds = array_values(array_unique(array_map('intval', $permissionIds)));

        DB::transaction(function () use ($role, $permissionIds): void {
            $role = Role::query()->whereKey($role->getKey())->lockForUpdate()->firstOrFail();
            $permissions = Permission::query()
                ->whereIn('id', $permissionIds)
                ->orderBy('name')
                ->lockForUpdate()
                ->get();

            if ($permissions->count() !== count($permissionIds)) {
                throw ValidationException::withMessages([
                    'permission_ids' => 'এক বা একাধিক নির্বাচিত অনুমতি আর উপলভ্য নেই।',
                ]);
            }

            $oldNames = $role->permissions()->orderBy('name')->pluck('name')->all();
            $newNames = $permissions->pluck('name')->all();

            if ($oldNames === $newNames) {
                return;
            }

            $role->permissions()->sync($permissionIds);
            app(PermissionResolver::class)->forgetForRole($role);

            app(AuditLogger::class)->log(
                'role.permissions_changed',
                $role,
                ['permissions' => $oldNames],
                ['permissions' => $newNames],
            );
        });
    }
}
