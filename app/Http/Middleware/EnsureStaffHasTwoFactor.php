<?php

namespace App\Http\Middleware;

use App\Domains\Identity\Models\User;
use App\Domains\Settings\Support\SecuritySettings;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureStaffHasTwoFactor
{
    public function handle(Request $request, Closure $next): Response
    {
        if (SecuritySettings::staffLoginMode() !== 'required') {
            return $next($request);
        }

        $user = $request->user('web');

        if (! $user instanceof User
            || ($user->two_factor_secret !== null && $user->two_factor_confirmed_at !== null)) {
            return $next($request);
        }

        if ($request->routeIs(
            'admin.settings.security.edit',
            'admin.settings.security.update',
            'admin.settings.password.update',
            'password.confirm',
            'password.confirm.store',
            'password.confirmation',
            'two-factor.enable',
            'two-factor.confirm',
            'two-factor.disable',
            'two-factor.qr-code',
            'two-factor.secret-key',
            'two-factor.recovery-codes',
            'admin.locale.update',
            'admin.notifications.*',
            'logout',
        )) {
            return $next($request);
        }

        return redirect()
            ->route('admin.settings.security.edit')
            ->with('warning', '২FA চালু করতে হবে। আগে আপনার authenticator অ্যাপ সেটআপ করুন।');
    }
}
