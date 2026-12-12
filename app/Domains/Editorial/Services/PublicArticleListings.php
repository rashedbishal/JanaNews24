<?php

namespace App\Domains\Editorial\Services;

use App\Domains\Editorial\Models\Article;
use Closure;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Pagination\LengthAwarePaginator;

class PublicArticleListings
{
    private const PER_PAGE = 20;

    public function __construct(private readonly PublicArticleCache $cache) {}

    /**
     * @param  Closure(Builder<Article>): void  $constraints
     * @return LengthAwarePaginator<int, Article>
     */
    public function paginate(string $scope, int $page, Closure $constraints): LengthAwarePaginator
    {
        $page = max(1, $page);

        /** @var LengthAwarePaginator<int, Article> $articles */
        $articles = $this->cache->rememberList($scope, $page, function () use ($constraints, $page): LengthAwarePaginator {
            $query = Article::query()
                ->publicVisible()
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

            $constraints($query);

            return $query
                ->orderByDesc('published_at')
                ->orderByDesc('id')
                ->paginate(self::PER_PAGE, ['*'], 'page', $page);
        });

        return $articles;
    }

    /**
     * @param  LengthAwarePaginator<int, Article>  $articles
     * @return array<string, mixed>
     */
    public function toPayload(LengthAwarePaginator $articles): array
    {
        $data = $articles->getCollection()
            ->map(fn (Article $article): array => $this->card($article))
            ->values()
            ->all();

        return [
            'current_page' => $articles->currentPage(),
            'data' => $data,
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
