<?php

namespace App\Domains\Editorial\Services;

use App\Domains\Editorial\Models\Article;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\Cache;

class RelatedArticles
{
    private const LIMIT = 6;

    public function __construct(private readonly PublicArticleListings $articleListings) {}

    /**
     * @return Collection<int, Article>
     */
    public function for(Article $article): Collection
    {
        return Cache::remember(
            "article:related:v1:{$article->getKey()}",
            now()->addMinutes(10),
            fn (): Collection => $this->build($article),
        );
    }

    /**
     * @return Collection<int, Article>
     */
    private function build(Article $article): Collection
    {
        $pinnedIds = $this->pinnedArticleIds($article);
        $pinned = new Collection;

        if ($pinnedIds !== []) {
            $pinnedQuery = Article::query()
                ->publicVisible()
                ->whereIn('articles.id', $pinnedIds);
            $this->articleListings->selectCardFields($pinnedQuery);
            $foundPinned = $pinnedQuery->get()->keyBy(static fn (Article $item): int => (int) $item->getKey());

            foreach ($pinnedIds as $pinnedId) {
                $item = $foundPinned->get($pinnedId);

                if ($item instanceof Article) {
                    $pinned->push($item);
                }
            }
        }

        $remaining = self::LIMIT - $pinned->count();

        if ($remaining <= 0) {
            return $pinned;
        }

        $tagIds = $article->tags()->pluck('tags.id')->map(static fn (int|string $id): int => (int) $id)->all();
        $categoryId = (int) $article->category_id;

        $related = Article::query()
            ->publicVisible()
            ->where('articles.id', '<>', $article->getKey());
        $this->articleListings->selectCardFields($related);
        $related->whereNotIn('articles.id', [
            (int) $article->getKey(),
            ...$pinnedIds,
        ]);
        $related->where(static function (Builder $query) use ($tagIds, $categoryId): void {
            if ($tagIds !== []) {
                $query
                    ->whereHas('tags', static fn (Builder $tags) => $tags->whereIn('tags.id', $tagIds))
                    ->orWhere('articles.category_id', $categoryId);
            } else {
                $query->where('articles.category_id', $categoryId);
            }
        });

        if ($tagIds !== []) {
            $related->withCount([
                'tags as shared_tag_count' => static fn (Builder $tags) => $tags->whereIn('tags.id', $tagIds),
            ]);
        } else {
            $related->selectRaw('0 AS shared_tag_count');
        }

        $related
            ->orderByRaw(
                'CASE WHEN articles.published_at >= ? THEN 1 ELSE 0 END DESC',
                [now('UTC')->subDays(30)],
            )
            ->orderByDesc('shared_tag_count');

        $related->orderByRaw(
            'CASE WHEN articles.category_id = ? THEN 1 ELSE 0 END DESC',
            [$categoryId],
        );

        $related
            ->orderByDesc('articles.published_at')
            ->orderByDesc('articles.id')
            ->limit($remaining);

        return $pinned->concat($related->get())->values();
    }

    /**
     * @return list<int>
     */
    private function pinnedArticleIds(Article $article): array
    {
        $body = $article->body;

        if ($body === null) {
            return [];
        }

        $ids = [];
        $stack = [$body];

        while ($stack !== []) {
            $node = array_pop($stack);

            if (
                ($node['type'] ?? null) === 'relatedLink'
                && is_array($node['attrs'] ?? null)
                && is_int($node['attrs']['articleId'] ?? null)
                && $node['attrs']['articleId'] !== (int) $article->getKey()
            ) {
                $ids[] = $node['attrs']['articleId'];
            }

            $children = $node['content'] ?? [];

            if (is_array($children)) {
                foreach (array_reverse($children) as $child) {
                    if (is_array($child)) {
                        $stack[] = $child;
                    }
                }
            }
        }

        return array_values(array_unique($ids));
    }
}
