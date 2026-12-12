<?php

namespace App\Domains\BreakingNews\Services;

use App\Domains\BreakingNews\Models\BreakingNews;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Services\PublicArticleListings;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Relations\Relation;
use Illuminate\Support\Facades\Cache;

class BreakingNewsBuilder
{
    private const CACHE_KEY = 'breaking:live:v1';

    public function __construct(private readonly PublicArticleListings $articleListings) {}

    /**
     * @return list<array<string, mixed>>
     */
    public function build(): array
    {
        return Cache::remember(self::CACHE_KEY, now()->addSeconds(30), function (): array {
            return array_values(BreakingNews::query()
                ->live()
                ->with(['article' => function (Relation $relation): void {
                    $query = $relation->getQuery();
                    $query->publicVisible();
                    $this->articleListings->selectCardFields($query);
                }])
                ->orderBy('display_order')
                ->orderBy('id')
                ->get()
                ->map(function (BreakingNews $breakingNews): ?array {
                    $article = $breakingNews->article;
                    if (! $article instanceof Article) {
                        return null;
                    }

                    return [
                        'id' => (int) $breakingNews->getKey(),
                        'headline' => $breakingNews->headline_override ?: $article->title,
                        'href' => route('public.articles.show', [
                            'id' => $article->getKey(),
                            'slug' => $article->slug,
                        ], false),
                        'article' => $this->articleListings->toCards(
                            new Collection([$article]),
                        )[0],
                    ];
                })
                ->filter()
                ->values()
                ->all());
        });
    }

    /**
     * @return list<array{id: int, headline: string, href: string}>
     */
    public function ticker(): array
    {
        return array_map(
            static fn (array $item): array => [
                'id' => $item['id'],
                'headline' => $item['headline'],
                'href' => $item['href'],
            ],
            $this->build(),
        );
    }

    public function invalidate(): void
    {
        Cache::forget(self::CACHE_KEY);
    }
}
