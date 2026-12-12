<?php

namespace App\Domains\Notifications\Services;

use App\Domains\Identity\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;

class NotificationRecipientResolver
{
    /**
     * @param  list<string>  $permissions
     * @return Collection<int, User>
     */
    public function withAnyPermission(array $permissions): Collection
    {
        return User::query()
            ->where('is_active', true)
            ->whereHas(
                'roles.permissions',
                static fn (Builder $query): Builder => $query->whereIn('permissions.name', $permissions),
            )
            ->get();
    }
}
