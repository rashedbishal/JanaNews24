<?php

namespace App\Domains\Notifications\Services;

use App\Domains\Identity\Enums\AdminPermission;
use App\Domains\Identity\Models\User;
use Illuminate\Database\Eloquent\Collection;

class NotificationRecipientResolver
{
    /**
     * @return Collection<int, User>
     */
    public function withPermission(AdminPermission|string $permission): Collection
    {
        return User::query()
            ->where('is_active', true)
            ->get()
            ->filter(static fn (User $user): bool => $user->hasPermission($permission))
            ->values();
    }
}
