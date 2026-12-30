<?php

namespace App\Providers;

use App\Domains\Editorial\Events\ArticlePublished;
use App\Domains\Editorial\Listeners\HandleArticlePublished;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Policies\ArticlePolicy;
use App\Domains\Identity\Enums\StaffRole;
use App\Domains\Identity\Models\User;
use App\Listeners\UpdateLastLoginAt;
use Carbon\CarbonImmutable;
use Illuminate\Auth\Events\Login;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Date;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Facades\Vite;
use Illuminate\Support\ServiceProvider;
use Illuminate\Validation\Rules\Password;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        if (filled($hotFile = config('app.vite_hot_file'))) {
            Vite::useHotFile($hotFile);
        }

        $this->configureDefaults();
        $this->configureSlowQueryLogging();
        $this->ignoreViteHotFileForBrowserTests();
        Event::listen(Login::class, UpdateLastLoginAt::class);
        Event::listen(ArticlePublished::class, HandleArticlePublished::class);
        Gate::policy(Article::class, ArticlePolicy::class);
        Gate::define('manage-admin-accounts', static fn (User $user): bool => $user->is_active
            && ! $user->trashed()
            && $user->role === StaffRole::SuperAdmin);
        Gate::define('viewPulse', static fn (User $user): bool => $user->is_active
            && ! $user->trashed()
            && $user->role === StaffRole::SuperAdmin);
        RateLimiter::for('comments', static fn (Request $request): Limit => Limit::perMinute(5)
            ->by($request->ip() ?? 'unknown'));
        RateLimiter::for('analytics', static fn (Request $request): Limit => Limit::perMinute(60)
            ->by(hash_hmac('sha256', $request->ip() ?? 'unknown', (string) config('app.key'))));

    }

    /**
     * Browser tests (`npm run test:e2e`) must load the production build even
     * while a developer's Vite dev server (and its `public/hot` file) is running.
     * Only the Playwright web server sets E2E_IGNORE_VITE_HOT.
     */
    protected function ignoreViteHotFileForBrowserTests(): void
    {
        if (app()->isLocal() && config('app.e2e_ignore_vite_hot')) {
            Vite::useHotFile(storage_path('framework/e2e-no-vite-hot'));
        }
    }

    protected function configureSlowQueryLogging(): void
    {
        $thresholdMs = max(0, (int) config('database.slow_query_log_ms', 0));

        if ($thresholdMs === 0) {
            return;
        }

        DB::listen(static function ($query) use ($thresholdMs): void {
            if ($query->time < $thresholdMs) {
                return;
            }

            Log::warning('Slow database query detected.', [
                'duration_ms' => $query->time,
                'sql' => $query->sql,
            ]);
        });
    }

    /**
     * Configure default behaviors for production-ready applications.
     */
    protected function configureDefaults(): void
    {
        Date::use(CarbonImmutable::class);

        DB::prohibitDestructiveCommands(
            app()->isProduction(),
        );

        Password::defaults(fn (): ?Password => app()->isProduction()
            ? Password::min(12)
                ->mixedCase()
                ->letters()
                ->numbers()
                ->symbols()
                ->uncompromised()
            : null,
        );
    }
}
