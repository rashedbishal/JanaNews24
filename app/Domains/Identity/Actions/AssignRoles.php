<?php

namespace App\Domains\Identity\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Identity\Models\Role;
use App\Domains\Identity\Models\User;
use App\Domains\Identity\Services\PermissionResolver;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class AssignRoles
{
    /**
     * @param  list<int|string>  $roleIds
     */
    public function handle(User $actor, User $user, array $roleIds): void
    {
        $roleIds = array_values(array_unique(array_map('intval', $roleIds)));

        DB::transaction(function () use ($actor, $user, $roleIds): void {
            $user = User::query()->whereKey($user->getKey())->lockForUpdate()->firstOrFail();
            $roles = Role::query()
                ->whereIn('id', $roleIds)
                ->orderBy('id')
                ->lockForUpdate()
                ->get();

            if ($roles->count() !== count($roleIds)) {
                throw ValidationException::withMessages([
                    'roles' => 'এক বা একাধিক নির্বাচিত ভূমিকা আর উপলভ্য নেই।',
                ]);
            }

            $currentRoles = $user->roles()->get(['roles.id', 'roles.name']);
            $oldNames = $currentRoles->pluck('name')->sort()->values()->all();
            $newNames = $roles->pluck('name')->sort()->values()->all();
            $currentIds = array_map('intval', $currentRoles->modelKeys());
            $newIds = array_map('intval', $roles->modelKeys());
            $addedIds = array_values(array_diff($newIds, $currentIds));
            $removedIds = array_values(array_diff($currentIds, $newIds));
            $addedRoles = $roles->whereIn('id', $addedIds);

            if (
                ! $actor->hasPermission('roles.manage')
                && $addedRoles->contains(
                    static fn (Role $role): bool => in_array($role->name, ['admin', 'super_admin'], true),
                )
            ) {
                throw new AuthorizationException('আপনার এই প্রশাসনিক ভূমিকা বরাদ্দ করার অনুমতি নেই।');
            }

            if (
                in_array('super_admin', $oldNames, true)
                && ! in_array('super_admin', $newNames, true)
            ) {
                $superAdminRole = Role::query()
                    ->where('name', 'super_admin')
                    ->lockForUpdate()
                    ->firstOrFail();
                $superAdminCount = $superAdminRole->users()
                    ->lockForUpdate()
                    ->count();

                if ($superAdminCount <= 1) {
                    throw ValidationException::withMessages([
                        'roles' => 'শেষ সুপার অ্যাডমিনের ভূমিকা সরানো যাবে না।',
                    ]);
                }
            }

            if ($addedIds !== []) {
                $pivotValues = $addedRoles
                    ->mapWithKeys(fn (Role $role): array => [
                        (int) $role->getKey() => [
                            'assigned_by' => $actor->getKey(),
                            'assigned_at' => now(),
                        ],
                    ])
                    ->all();

                $user->roles()->syncWithoutDetaching($pivotValues);
            }

            if ($removedIds !== []) {
                $user->roles()->detach($removedIds);
            }

            if ($oldNames !== $newNames) {
                app(PermissionResolver::class)->forgetForUser($user);

                app(AuditLogger::class)->log(
                    'user.roles_changed',
                    $user,
                    ['roles' => $oldNames],
                    ['roles' => $newNames],
                );
            }
        });
    }
}
