<?php

namespace App\Actions\Fortify;

use App\Domains\Settings\Support\SecuritySettings;
use Laravel\Fortify\Actions\RedirectIfTwoFactorAuthenticatable;

class RedirectStaffForTwoFactorAuthentication extends RedirectIfTwoFactorAuthenticatable
{
    public function handle($request, $next)
    {
        $mode = SecuritySettings::staffLoginMode();

        if ($mode === 'off') {
            return $next($request);
        }

        $user = $this->validateCredentials($request);
        $enabled = $user
            && $user->two_factor_secret
            && $user->two_factor_confirmed_at !== null;

        if ($enabled) {
            return $this->twoFactorChallengeResponse($request, $user);
        }

        return $next($request);
    }
}
