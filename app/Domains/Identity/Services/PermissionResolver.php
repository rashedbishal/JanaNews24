<?php

namespace App\Domains\Identity\Services;

use App\Domains\Identity\Models\Role;
use App\Domains\Identity\Models\User;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;

class PermissionResolver
{
    /**
     * @return list<string>
     */
    public function permissionsFor(User $user): array
    {
        if (! $user->exists || $user->getKey() === null) {
            return [];
        }

        return Cache::store('redis')->rememberForever($this->userCacheKey((int) $user->getKey()), function () use ($user): array {
            $permissions = $user->roles()
                ->with('permissions')
                ->get()
                ->flatMap(static fn (Role $role) => $role->permissions->pluck('name'))
                ->unique()
                ->values()
                ->all();

            sort($permissions, SORT_STRING);

            return $permissions;
        });
    }

    public function forgetForUser(User|int $user): void
    {
        $userId = $user instanceof User ? $user->getKey() : $user;

        if ($userId !== null) {
            Cache::store('redis')->forget($this->userCacheKey((int) $userId));
        }
    }

    public function forgetForRole(Role|int $role): void
    {
        $roleId = $role instanceof Role ? $role->getKey() : $role;

        if ($roleId === null) {
            return;
        }

        DB::table('user_roles')
            ->where('role_id', $roleId)
            ->pluck('user_id')
            ->each(fn (int $userId) => $this->forgetForUser($userId));
    }

    private function userCacheKey(int $userId): string
    {
        return "perm:user:{$userId}";
    }
}
