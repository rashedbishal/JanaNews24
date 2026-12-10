<?php

namespace App\Http\Middleware;

use App\Domains\Identity\Models\User;
use App\Domains\Identity\Services\PermissionResolver;
use App\Support\Bangla\BanglaFormatter;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * @var array<int, string>
     */
    protected $withoutSsr = ['admin', 'admin/*'];

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    public function rootView(Request $request): string
    {
        return $request->is('admin', 'admin/*') ? 'admin' : parent::rootView($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user('web');

        return [
            ...parent::share($request),
            'app' => [
                'name' => config('app.name'),
            ],
            'site' => [
                'settings' => [
                    'display' => [
                        'day_periods' => app(BanglaFormatter::class)->dayPeriods(),
                    ],
                ],
            ],
            'auth' => [
                'user' => $user instanceof User ? [
                    'id' => $user->getKey(),
                    'name' => $user->name,
                    'avatar' => $user->avatar?->url,
                    'designation' => $user->designation,
                    'email' => $user->email,
                ] : null,
                'permissions' => $user instanceof User
                    ? app(PermissionResolver::class)->permissionsFor($user)
                    : [],
            ],
            'flash' => [
                'success' => fn (): ?string => $request->session()->get('success'),
                'error' => fn (): ?string => $request->session()->get('error'),
            ],
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
        ];
    }
}
