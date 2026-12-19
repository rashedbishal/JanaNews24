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
use Illuminate\Support\Facades\RateLimiter;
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
        $this->configureDefaults();
        Event::listen(Login::class, UpdateLastLoginAt::class);
        Event::listen(ArticlePublished::class, HandleArticlePublished::class);
        Gate::policy(Article::class, ArticlePolicy::class);
        Gate::define('manage-admin-accounts', static fn (User $user): bool => $user->is_active
            && ! $user->trashed()
            && $user->role === StaffRole::SuperAdmin);
        RateLimiter::for('comments', static fn (Request $request): Limit => Limit::perMinute(5)
            ->by($request->ip() ?? 'unknown'));
        RateLimiter::for('analytics', static fn (Request $request): Limit => Limit::perMinute(60)
            ->by(hash_hmac('sha256', $request->ip() ?? 'unknown', (string) config('app.key'))));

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
