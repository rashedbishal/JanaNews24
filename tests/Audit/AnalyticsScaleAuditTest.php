<?php

use App\Domains\Analytics\Services\AnalyticsReport;
use App\Domains\Editorial\Models\Article;
use Carbon\CarbonImmutable;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

uses(TestCase::class, RefreshDatabase::class);

it('measures analytics report and aggregation queries over fifty thousand raw views', function (): void {
    config(['analytics.raw_retention_days' => 90]);
    $now = CarbonImmutable::now('UTC');
    $articles = Article::factory()->count(20)->create();
    $articleIds = $articles->modelKeys();
    $rows = [];

    for ($index = 0; $index < 50_000; $index++) {
        $daysAgo = ($index % 100) + 1;
        $rows[] = [
            'article_id' => $articleIds[$index % count($articleIds)],
            'viewed_at' => $now->subDays($daysAgo)->startOfDay()
                ->addSeconds($index % 86_400)
                ->toDateTimeString(),
            'visitor_hash' => hash('sha256', 'scale-visitor-'.($index % 30_000)),
            'referrer_domain' => $index % 3 === 0 ? null : 'scale.example.test',
            'device_type' => ['desktop', 'mobile', 'tablet'][$index % 3],
        ];

        if (count($rows) === 1_000) {
            DB::table('article_views')->insert($rows);
            $rows = [];
        }
    }

    if ($rows !== []) {
        DB::table('article_views')->insert($rows);
    }

    DB::flushQueryLog();
    DB::enableQueryLog();
    $overview = app(AnalyticsReport::class)->overview();
    $reportQueries = DB::getQueryLog();
    DB::disableQueryLog();

    $reportPlans = [];
    $breakdownPlans = [];
    foreach ($reportQueries as $query) {
        if (! str_contains(strtolower($query['query']), 'article_views')) {
            continue;
        }

        $plan = array_map(
            static fn (object $row): array => (array) $row,
            DB::select('EXPLAIN '.$query['query'], $query['bindings']),
        );
        $reportPlans[] = $plan;
        $sql = strtolower($query['query']);
        if (str_contains($sql, 'device_type')) {
            $breakdownPlans['device'] = $plan;
        } elseif (str_contains($sql, 'referrer_domain')) {
            $breakdownPlans['referrer'] = $plan;
        }
    }

    DB::flushQueryLog();
    DB::enableQueryLog();
    expect(Artisan::call('analytics:aggregate'))->toBe(0);
    $aggregateQueries = DB::getQueryLog();
    DB::disableQueryLog();

    $aggregatePlan = null;
    $prunePlan = null;
    foreach ($aggregateQueries as $query) {
        $sql = strtolower($query['query']);
        if (str_starts_with($sql, 'select') && str_contains($sql, 'article_views')) {
            $aggregatePlan = DB::select('EXPLAIN '.$query['query'], $query['bindings']);
        }
        if (str_starts_with($sql, 'delete') && str_contains($sql, 'article_views')) {
            $prunePlan = DB::select('EXPLAIN '.$query['query'], $query['bindings']);
        }
    }

    expect(count($reportQueries))->toBe(8)
        ->and(count($reportPlans))->toBe(8)
        ->and(array_keys($breakdownPlans))->toBe(['device', 'referrer'])
        ->and(count($aggregateQueries))->toBe(3)
        ->and($aggregatePlan)->not->toBeNull()
        ->and($prunePlan)->not->toBeNull()
        ->and($overview['views_by_day'])->toHaveCount(30)
        ->and((int) DB::table('article_views')->count())->toBeLessThan(50_000);

    foreach ($reportPlans as $plan) {
        $viewPlan = collect($plan)->first(
            static fn (array $row): bool => in_array($row['table'], ['views', 'article_views'], true),
        );

        expect($viewPlan)->not->toBeNull()
            ->and($viewPlan['type'])->not->toBe('ALL')
            ->and($viewPlan['key'])->not->toBeNull();
    }

    $devicePlan = collect($breakdownPlans['device'])->firstWhere('table', 'article_views');
    $referrerPlan = collect($breakdownPlans['referrer'])->firstWhere('table', 'article_views');
    $aggregateViewPlan = (array) $aggregatePlan[0];
    $pruneViewPlan = (array) $prunePlan[0];

    expect($devicePlan['key'])->toBe('article_views_viewed_at_device_type_index')
        ->and($referrerPlan['key'])->toBe('article_views_viewed_at_referrer_domain_index')
        ->and($aggregateViewPlan['type'])->toBe('range')
        ->and($aggregateViewPlan['key'])->toBe('article_views_viewed_at_index')
        ->and($pruneViewPlan['type'])->toBe('range')
        ->and($pruneViewPlan['key'])->toBe('article_views_viewed_at_index');
})->skip(fn (): bool => env('RUN_AUDIT_TESTS') !== '1');
