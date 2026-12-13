<?php

namespace App\Domains\Editorial\Services;

use App\Domains\Editorial\Models\Article;
use Closure;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Collection;

class PublicArticleListings
{
    private const PER_PAGE = 20;

    public function __construct(private readonly PublicArticleCache $cache) {}

    /**
     * @param  Closure(Builder<Article>): void  $constraints
     * @return array<string, mixed>
     */
    public function paginate(string $scope, int $page, Closure $constraints): array
    {
        $page = max(1, $page);

        /** @var array{data: list<array<string, mixed>>, total: int} $listing */
        $listing = $this->cache->rememberList($scope, $page, function () use ($constraints, $page): array {
            $query = Article::query()->publicVisible();
            $this->selectCardFields($query);

            $constraints($query);

            $articles = $query
                ->orderByDesc('published_at')
                ->orderByDesc('id')
                ->paginate(self::PER_PAGE, ['*'], 'page', $page);

            return [
                'data' => $this->toCards($articles->getCollection()),
                'total' => $articles->total(),
            ];
        });

        $paginator = new LengthAwarePaginator(
            $listing['data'],
            $listing['total'],
            self::PER_PAGE,
            $page,
            [
                'path' => LengthAwarePaginator::resolveCurrentPath(),
                'query' => request()->query(),
                'pageName' => 'page',
            ],
        );

        return $this->toPayload($paginator);
    }

    /**
     * @param  Builder<Article>  $query
     */
    public function selectCardFields(Builder $query): void
    {
        $query
            ->select([
                'id',
                'author_id',
                'category_id',
                'title',
                'slug',
                'summary',
                'featured_media_id',
                'is_sponsored',
                'published_at',
            ])
            ->with([
                'category:id,name,slug,is_active',
                'featuredMedia:id,storage_path,disk,variants,alt_text',
                'firstAuthor:id,name,slug,is_active',
                'author:id,name',
            ]);
    }

    /**
     * @param  LengthAwarePaginator<int, array<string, mixed>>  $articles
     * @return array<string, mixed>
     */
    private function toPayload(LengthAwarePaginator $articles): array
    {
        return [
            'current_page' => $articles->currentPage(),
            'data' => $articles->getCollection()->all(),
            'first_page_url' => $articles->url(1),
            'from' => $articles->firstItem(),
            'last_page' => $articles->lastPage(),
            'last_page_url' => $articles->url($articles->lastPage()),
            'links' => $articles->linkCollection()->toArray(),
            'next_page_url' => $articles->nextPageUrl(),
            'path' => $articles->path(),
            'per_page' => $articles->perPage(),
            'prev_page_url' => $articles->previousPageUrl(),
            'to' => $articles->lastItem(),
            'total' => $articles->total(),
        ];
    }

    /**
     * @param  Collection<int, Article>  $articles
     * @return list<array<string, mixed>>
     */
    public function toCards(Collection $articles): array
    {
        return array_values($articles
            ->map(fn (Article $article): array => $this->card($article))
            ->all());
    }

    /**
     * @return array<string, mixed>
     */
    private function card(Article $article): array
    {
        $author = $article->firstAuthor->first();
        $media = $article->featuredMedia;
        $imageUrl = null;

        if ($media !== null) {
            $imageUrl = $media->hasVariant(400)
                ? $media->variantUrl(400)
                : $media->url;
        }

        return [
            'id' => (int) $article->getKey(),
            'title' => $article->title,
            'slug' => (string) $article->slug,
            'summary' => $article->summary,
            'published_at' => $article->published_at?->toIso8601String(),
            'is_sponsored' => $article->is_sponsored,
            'category' => $article->category === null ? null : [
                'name' => $article->category->name,
                'slug' => $article->category->is_active ? $article->category->slug : null,
            ],
            'author' => $author === null
                ? ($article->author === null ? null : [
                    'name' => $article->author->name,
                    'slug' => null,
                ])
                : [
                    'name' => $author->name,
                    'slug' => $author->is_active ? $author->slug : null,
                ],
            'featured_image' => $media === null ? null : [
                'url' => $imageUrl,
                'alt' => $media->alt_text,
            ],
        ];
    }
}
