<?php

namespace App\Domains\Analytics\Actions;

use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

class AggregateArticleViews
{
    /**
     * @return array{aggregated: int, pruned: int}
     */
    public function handle(CarbonImmutable $date): array
    {
        $start = $date->utc()->startOfDay();
        $end = $start->addDay();
        $dailyRows = DB::table('article_views')
            ->selectRaw('article_id, COUNT(*) AS views, COUNT(DISTINCT visitor_hash) AS unique_visitors')
            ->where('viewed_at', '>=', $start)
            ->where('viewed_at', '<', $end)
            ->groupBy('article_id')
            ->get();

        $rows = $dailyRows->map(static fn (object $row): array => [
            'article_id' => (int) $row->article_id,
            'date' => $start->toDateString(),
            'views' => (int) $row->views,
            'unique_visitors' => (int) $row->unique_visitors,
        ])->all();

        if ($rows !== []) {
            DB::table('article_view_daily')->upsert(
                $rows,
                ['article_id', 'date'],
                ['views', 'unique_visitors'],
            );
        }

        $retentionDays = max(1, (int) config('analytics.raw_retention_days', 90));
        $pruned = DB::table('article_views')
            ->where('viewed_at', '<', now('UTC')->subDays($retentionDays))
            ->delete();

        return [
            'aggregated' => count($rows),
            'pruned' => $pruned,
        ];
    }
}
