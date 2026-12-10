<?php

namespace App\Support\Policies;

use App\Domains\Identity\Models\User;

abstract class Policy
{
    protected function permits(User $user, string $permission): bool
    {
        return $user->hasPermission($permission);
    }
}
