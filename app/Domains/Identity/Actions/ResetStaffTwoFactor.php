<?php

namespace App\Domains\Identity\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Identity\Models\User;

final class ResetStaffTwoFactor
{
    public function __construct(private readonly AuditLogger $auditLogger) {}

    public function handle(User $user): void
    {
        $old = [
            'two_factor_secret' => $user->two_factor_secret,
            'two_factor_recovery_codes' => $user->two_factor_recovery_codes,
            'two_factor_confirmed_at' => $user->two_factor_confirmed_at,
        ];

        $user->forceFill([
            'two_factor_secret' => null,
            'two_factor_recovery_codes' => null,
            'two_factor_confirmed_at' => null,
        ])->save();

        $this->auditLogger->log(
            'staff.2fa.reset',
            'users',
            $old,
            [
                'two_factor_secret' => null,
                'two_factor_recovery_codes' => null,
                'two_factor_confirmed_at' => null,
            ],
        );
    }
}
