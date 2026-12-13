<?php

namespace App\Domains\Identity\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Identity\Models\User;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ChangeUserStatus
{
    public function handle(User $actor, User $user, bool $isActive): void
    {
        if (! $isActive && $actor->is($user)) {
            throw new AuthorizationException('আপনি নিজের কর্মী অ্যাকাউন্ট নিষ্ক্রিয় করতে পারবেন না।');
        }

        DB::transaction(function () use ($user, $isActive): void {
            if (! $isActive) {
                $activeStaffIds = User::query()
                    ->where('is_active', true)
                    ->orderBy('id')
                    ->lockForUpdate()
                    ->pluck('id');

                if ($activeStaffIds->count() <= 1 && $activeStaffIds->contains($user->getKey())) {
                    throw ValidationException::withMessages([
                        'user' => 'শেষ সক্রিয় কর্মীকে নিষ্ক্রিয় করা যাবে না।',
                    ]);
                }
            }

            $user = User::query()->whereKey($user->getKey())->lockForUpdate()->firstOrFail();

            if ($user->is_active !== $isActive) {
                $previousStatus = $user->is_active;
                $user->forceFill(['is_active' => $isActive])->save();

                app(AuditLogger::class)->log(
                    $isActive ? 'user.activated' : 'user.deactivated',
                    $user,
                    ['is_active' => $previousStatus],
                    ['is_active' => $isActive],
                );
            }

            if (! $isActive) {
                DB::table((string) config('session.table', 'sessions'))
                    ->where('user_id', $user->getKey())
                    ->delete();
            }
        });
    }
}
