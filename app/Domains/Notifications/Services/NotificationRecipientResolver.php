<?php

namespace App\Domains\Notifications\Services;

use App\Domains\Identity\Models\User;
use Illuminate\Database\Eloquent\Collection;

class NotificationRecipientResolver
{
    /**
     * @return Collection<int, User>
     */
    public function activeStaff(): Collection
    {
        return User::query()
            ->where('is_active', true)
            ->get();
    }
}
