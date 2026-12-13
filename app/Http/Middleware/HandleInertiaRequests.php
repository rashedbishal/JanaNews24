<?php

namespace App\Http\Middleware;

use App\Domains\Advertising\Services\AdResolver;
use App\Domains\BreakingNews\Services\BreakingNewsBuilder;
use App\Domains\Identity\Models\User;
use App\Domains\Identity\Services\PermissionResolver;
use App\Domains\Readers\Models\Reader;
use App\Domains\Settings\Services\PublicSiteSettings;
use App\Domains\Taxonomy\Services\NavigationBuilder;
use App\Support\Bangla\BanglaFormatter;
use Illuminate\Http\Request;
use Illuminate\Notifications\DatabaseNotification;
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
        $isAdminPage = $request->is('admin', 'admin/*')
            || $request->routeIs('login', 'password.*', 'two-factor.login');

        return $isAdminPage ? 'admin' : parent::rootView($request);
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

        $shared = [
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
            'notifications' => fn (): ?array => $user instanceof User ? [
                'unread_count' => $user->unreadNotifications()->count(),
                'latest' => $user->unreadNotifications()
                    ->latest()
                    ->limit(5)
                    ->get()
                    ->map(static function (DatabaseNotification $notification): array {
                        $title = $notification->data['title'] ?? null;
                        $message = $notification->data['message'] ?? null;
                        $url = $notification->data['url'] ?? null;

                        return [
                            'id' => (string) $notification->getKey(),
                            'title' => is_string($title) ? $title : 'নতুন বিজ্ঞপ্তি',
                            'message' => is_string($message) ? $message : '',
                            'url' => is_string($url) && str_starts_with($url, '/admin/') ? $url : null,
                        ];
                    })
                    ->all(),
            ] : null,
            'flash' => [
                'success' => fn (): ?string => $request->session()->get('success'),
                'error' => fn (): ?string => $request->session()->get('error'),
            ],
            'adminLocale' => 'bn',
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
        ];

        if ($request->routeIs('public.*', 'reader.*')) {
            app()->setLocale('bn');
            $shared['adminLocale'] = 'bn';
        } elseif ($request->is('admin', 'admin/*') || $request->routeIs('login', 'password.*', 'two-factor.login')) {
            $shared['adminLocale'] = app()->getLocale() === 'en' ? 'en' : 'bn';
        }

        if ($request->routeIs('public.*', 'reader.*')) {
            $shared['navigation'] = fn (): array => app(NavigationBuilder::class)->build();
            $shared['publicSite'] = fn (): array => app(PublicSiteSettings::class)->get();
            $shared['breakingNews'] = fn (): array => app(BreakingNewsBuilder::class)->ticker();
            $shared['reader'] = fn (): ?array => $this->readerSummary($request);
            $shared['adPlacements'] = fn (): array => app(AdResolver::class)->for(
                $request->routeIs('public.home')
                    ? 'home'
                    : ($request->routeIs('public.articles.show') ? 'article' : 'listing'),
            );
        }

        return $shared;
    }

    /**
     * @return array{id: int, name: string, email: string, avatar_url: ?string, email_verified: bool}|null
     */
    private function readerSummary(Request $request): ?array
    {
        $reader = $request->user('reader');

        if (! $reader instanceof Reader) {
            return null;
        }

        return [
            'id' => (int) $reader->getKey(),
            'name' => $reader->name,
            'email' => $reader->email,
            'avatar_url' => $reader->avatar?->url,
            'email_verified' => $reader->hasVerifiedEmail(),
        ];
    }
}
