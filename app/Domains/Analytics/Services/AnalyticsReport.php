<?php

namespace App\Domains\Analytics\Services;

use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;

class AnalyticsReport
{
    /**
     * @return list<array{id: int, title: string, views: int, category: string|null, author: string|null}>
     */
    public function topArticles(CarbonImmutable $since, int $limit = 10): array
    {
        $rows = DB::table('article_views as views')
            ->join('articles', 'articles.id', '=', 'views.article_id')
            ->leftJoin('categories', 'categories.id', '=', 'articles.category_id')
            ->leftJoin('users', 'users.id', '=', 'articles.author_id')
            ->whereNull('articles.deleted_at')
            ->where('views.viewed_at', '>=', $since)
            ->select([
                'articles.id',
                'articles.title',
                'categories.name as category',
                'users.name as author',
            ])
            ->selectRaw('COUNT(views.id) AS views')
            ->groupBy('articles.id', 'articles.title', 'categories.name', 'users.name')
            ->orderByDesc('views')
            ->limit($limit)
            ->get()
            ->map(static fn (object $row): array => [
                'id' => (int) $row->id,
                'title' => (string) $row->title,
                'views' => (int) $row->views,
                'category' => $row->category === null ? null : (string) $row->category,
                'author' => $row->author === null ? null : (string) $row->author,
            ])
            ->all();

        return array_values($rows);
    }

    /**
     * @return array{
     *     top_articles: array{'24h': list<array{id: int, title: string, views: int, category: string|null, author: string|null}>, '7d': list<array{id: int, title: string, views: int, category: string|null, author: string|null}>, '30d': list<array{id: int, title: string, views: int, category: string|null, author: string|null}>},
     *     views_by_day: list<array{date: string, views: int}>,
     *     by_category: list<array{name: string, views: int}>,
     *     by_device: list<array{name: string, views: int}>,
     *     by_referrer: list<array{name: string, views: int}>,
     *     by_author: list<array{name: string, views: int}>
     * }
     */
    public function overview(): array
    {
        $now = CarbonImmutable::now('UTC');
        $thirtyDaysAgo = $now->subDays(30);

        return [
            'top_articles' => [
                '24h' => $this->topArticles($now->subHours(24)),
                '7d' => $this->topArticles($now->subDays(7)),
                '30d' => $this->topArticles($thirtyDaysAgo),
            ],
            'views_by_day' => $this->viewsByDay($now),
            'by_category' => $this->byCategory($thirtyDaysAgo),
            'by_device' => $this->byDevice($thirtyDaysAgo),
            'by_referrer' => $this->byReferrer($thirtyDaysAgo),
            'by_author' => $this->byAuthor($thirtyDaysAgo),
        ];
    }

    /**
     * @return list<array{date: string, views: int}>
     */
    private function viewsByDay(CarbonImmutable $now): array
    {
        $grouped = DB::table('article_views')
            ->where('viewed_at', '>=', $now->startOfDay()->subDays(29))
            ->selectRaw('DATE(viewed_at) AS date, COUNT(*) AS views')
            ->groupBy('date')
            ->pluck('views', 'date');

        $days = [];
        $firstDay = $now->startOfDay()->subDays(29);
        for ($offset = 0; $offset < 30; $offset++) {
            $date = $firstDay->addDays($offset)->toDateString();
            $days[] = [
                'date' => $date,
                'views' => (int) ($grouped[$date] ?? 0),
            ];
        }

        return $days;
    }

    /**
     * @return list<array{name: string, views: int}>
     */
    private function byCategory(CarbonImmutable $since): array
    {
        $rows = DB::table('article_views as views')
            ->join('articles', 'articles.id', '=', 'views.article_id')
            ->join('categories', 'categories.id', '=', 'articles.category_id')
            ->whereNull('articles.deleted_at')
            ->where('views.viewed_at', '>=', $since)
            ->select('categories.name as name')
            ->selectRaw('COUNT(views.id) AS views')
            ->groupBy('categories.id', 'categories.name')
            ->orderByDesc('views')
            ->limit(20)
            ->get()
            ->map(static fn (object $row): array => [
                'name' => (string) $row->name,
                'views' => (int) $row->views,
            ])
            ->all();

        return array_values($rows);
    }

    /**
     * @return list<array{name: string, views: int}>
     */
    private function byDevice(CarbonImmutable $since): array
    {
        $rows = DB::table('article_views')
            ->where('viewed_at', '>=', $since)
            ->selectRaw("COALESCE(device_type, 'unknown') AS name, COUNT(*) AS views")
            ->groupBy('device_type')
            ->orderByDesc('views')
            ->get()
            ->map(static fn (object $row): array => [
                'name' => (string) $row->name,
                'views' => (int) $row->views,
            ])
            ->all();

        return array_values($rows);
    }

    /**
     * @return list<array{name: string, views: int}>
     */
    private function byReferrer(CarbonImmutable $since): array
    {
        $rows = DB::table('article_views')
            ->where('viewed_at', '>=', $since)
            ->selectRaw('COALESCE(referrer_domain, ?) AS name, COUNT(*) AS views', [
                __('admin.analytics.direct'),
            ])
            ->groupBy('referrer_domain')
            ->orderByDesc('views')
            ->limit(20)
            ->get()
            ->map(static fn (object $row): array => [
                'name' => (string) $row->name,
                'views' => (int) $row->views,
            ])
            ->all();

        return array_values($rows);
    }

    /**
     * @return list<array{name: string, views: int}>
     */
    private function byAuthor(CarbonImmutable $since): array
    {
        $rows = DB::table('article_views as views')
            ->join('articles', 'articles.id', '=', 'views.article_id')
            ->join('users', 'users.id', '=', 'articles.author_id')
            ->whereNull('articles.deleted_at')
            ->whereNull('users.deleted_at')
            ->where('views.viewed_at', '>=', $since)
            ->select('users.name as name')
            ->selectRaw('COUNT(views.id) AS views')
            ->groupBy('users.id', 'users.name')
            ->orderByDesc('views')
            ->limit(20)
            ->get()
            ->map(static fn (object $row): array => [
                'name' => (string) $row->name,
                'views' => (int) $row->views,
            ])
            ->all();

        return array_values($rows);
    }
}
