<?php

namespace App\Http\Middleware;

use App\Domains\Identity\Models\User;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class SetAdminLocale
{
    public function handle(Request $request, Closure $next): Response
    {
        $isAdminContext = $request->is('admin', 'admin/*')
            || $request->routeIs(
                'login',
                'password.*',
                'two-factor.login',
            );

        if (! $isAdminContext) {
            app()->setLocale('bn');

            return $next($request);
        }

        $user = $request->user('web');
        $preferredLocale = $user instanceof User
            ? $user->ui_locale
            : $request->cookie('admin_locale', 'bn');
        $locale = in_array($preferredLocale, ['bn', 'en'], true) ? $preferredLocale : 'bn';

        app()->setLocale($locale);

        return $next($request);
    }
}
