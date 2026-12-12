<?php

use App\Domains\Analytics\Actions\AggregateArticleViews;
use App\Domains\Analytics\Http\Middleware\VerifyBeaconOrigin;
use App\Domains\Analytics\Jobs\RecordArticleView;
use App\Domains\Analytics\Models\ArticleView;
use App\Domains\Analytics\Models\ArticleViewDaily;
use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Models\Permission;
use App\Domains\Identity\Models\Role;
use App\Domains\Identity\Models\User;
use App\Domains\Identity\Services\PermissionResolver;
use App\Http\Middleware\StartSessionForPublicRequests;
use Carbon\CarbonImmutable;
use Database\Seeders\PermissionSeeder;
use Illuminate\Foundation\Http\Middleware\PreventRequestForgery;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function (): void {
    $this->seed(PermissionSeeder::class);
});

it('queues privacy-safe article views and deduplicates repeat beacons', function (): void {
    Queue::fake();
    $article = Article::factory()->create([
        'status' => 'published',
        'published_at' => now(),
    ]);
    $ip = '203.0.113.42';
    $userAgent = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile';
    $dailySalt = hash_hmac('sha256', now('UTC')->toDateString(), (string) config('app.key'));
    $visitorHash = hash('sha256', $ip.$userAgent.$dailySalt);
    Cache::forget("analytics:view:{$article->getKey()}:{$visitorHash}");

    foreach (range(1, 2) as $requestNumber) {
        $this->withHeaders([
            'Origin' => config('app.url'),
            'User-Agent' => $userAgent,
            'Referer' => 'https://news.example.test/section/story?secret=value',
        ])->withServerVariables(['REMOTE_ADDR' => $ip])
            ->post(route('public.analytics.beacon', ['id' => $article->getKey()]))
            ->assertNoContent();
    }

    Queue::assertPushedTimes(RecordArticleView::class, 1);
    expect(Schema::getColumnListing('article_views'))->not->toContain('ip')
        ->not->toContain('user_agent');

    (new RecordArticleView(
        (int) $article->getKey(),
        $visitorHash,
        'mobile',
        'news.example.test',
        now('UTC')->toDateTimeString(),
    ))->handle();

    expect(ArticleView::query()->count())->toBe(1)
        ->and(ArticleView::query()->sole()->visitor_hash)->toBe($visitorHash)
        ->and(ArticleView::query()->sole()->device_type)->toBe('mobile')
        ->and(ArticleView::query()->sole()->referrer_domain)->toBe('news.example.test')
        ->and(ArticleView::query()->sole()->visitor_hash)->not->toContain($ip);
});

it('rejects cross-origin and bot beacons without queuing a view', function (): void {
    Queue::fake();
    $article = Article::factory()->create([
        'status' => 'published',
        'published_at' => now(),
    ]);

    $this->withHeaders([
        'Origin' => 'https://attacker.example',
        'User-Agent' => 'Mozilla/5.0',
    ])->post(route('public.analytics.beacon', ['id' => $article->getKey()]))
        ->assertForbidden();

    $this->withHeaders([
        'Origin' => config('app.url'),
        'User-Agent' => 'Googlebot/2.1',
    ])->post(route('public.analytics.beacon', ['id' => $article->getKey()]))
        ->assertNoContent();

    Queue::assertNothingPushed();

    $route = app('router')->getRoutes()->getByName('public.analytics.beacon');
    expect($route?->gatherMiddleware())->toContain(VerifyBeaconOrigin::class)
        ->and($route?->excludedMiddleware())->toContain(
            PreventRequestForgery::class,
        )
        ->and($route?->excludedMiddleware())->toContain(
            StartSessionForPublicRequests::class,
        );
});

it('aggregates unique visitors idempotently and prunes expired raw views', function (): void {
    config(['analytics.raw_retention_days' => 90]);
    $article = Article::factory()->create();
    $otherArticle = Article::factory()->create();
    $yesterday = CarbonImmutable::now('UTC')->subDay()->startOfDay();

    foreach (['visitor-one', 'visitor-one', 'visitor-two'] as $visitorHash) {
        ArticleView::query()->create([
            'article_id' => $article->getKey(),
            'viewed_at' => $yesterday->addHours(12),
            'visitor_hash' => hash('sha256', $visitorHash),
            'device_type' => 'desktop',
        ]);
    }
    ArticleView::query()->create([
        'article_id' => $otherArticle->getKey(),
        'viewed_at' => $yesterday->addHours(13),
        'visitor_hash' => hash('sha256', 'other-visitor'),
        'device_type' => 'mobile',
    ]);
    $oldView = ArticleView::query()->create([
        'article_id' => $article->getKey(),
        'viewed_at' => CarbonImmutable::now('UTC')->subDays(91),
        'visitor_hash' => hash('sha256', 'expired-visitor'),
        'device_type' => 'desktop',
    ]);

    $aggregate = app(AggregateArticleViews::class);
    expect($aggregate->handle($yesterday))->toBe(['aggregated' => 2, 'pruned' => 1]);
    $daily = ArticleViewDaily::query()
        ->where('article_id', $article->getKey())
        ->whereDate('date', $yesterday->toDateString())
        ->firstOrFail();
    expect($daily->views)->toBe(3)
        ->and($daily->unique_visitors)->toBe(2)
        ->and(ArticleViewDaily::query()
            ->where('article_id', $otherArticle->getKey())
            ->whereDate('date', $yesterday->toDateString())
            ->value('unique_visitors'))->toBe(1)
        ->and($oldView->fresh())->toBeNull();

    expect($aggregate->handle($yesterday)['aggregated'])->toBe(2)
        ->and($daily->fresh()->views)->toBe(3);
});

it('shows analytics reports only to permitted staff', function (): void {
    $staff = analyticsTestUser();
    $article = Article::factory()->create([
        'author_id' => $staff->getKey(),
        'title' => 'বিশ্লেষণের সংবাদ',
    ]);
    ArticleView::query()->create([
        'article_id' => $article->getKey(),
        'viewed_at' => now(),
        'visitor_hash' => hash('sha256', 'analytics-view'),
        'device_type' => 'tablet',
        'referrer_domain' => 'search.example.test',
    ]);

    $unauthorized = User::factory()->create();
    app(PermissionResolver::class)->forgetForUser($unauthorized);
    $this->actingAs($unauthorized)
        ->get(route('admin.analytics.index'))
        ->assertForbidden();

    $this->actingAs($staff)
        ->get(route('admin.analytics.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/analytics/index')
            ->where('top_articles.24h.0.title', 'বিশ্লেষণের সংবাদ')
            ->where('top_articles.24h.0.views', 1)
            ->where('by_category.0.name', $article->category->name)
            ->where('by_device.0.name', 'tablet')
            ->where('by_referrer.0.name', 'search.example.test')
            ->where('by_author.0.name', $staff->name)
            ->has('views_by_day', 30));

    app(PermissionResolver::class)->forgetForUser($staff);
});

function analyticsTestUser(): User
{
    $role = Role::query()->create([
        'name' => 'analytics-manager-'.Str::lower(Str::random(8)),
        'display_name' => 'Analytics manager',
        'is_system' => false,
    ]);
    $role->permissions()->attach(Permission::query()->where('name', 'analytics.view')->firstOrFail());
    $user = User::factory()->create();
    $user->roles()->attach($role, ['assigned_at' => now()]);
    app(PermissionResolver::class)->forgetForUser($user);

    return $user;
}
