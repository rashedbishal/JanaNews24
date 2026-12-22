<?php

namespace App\Domains\Homepage\Services;

use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Services\PublicArticleListings;
use App\Domains\Homepage\Enums\HomepageSourceType;
use App\Domains\Homepage\Models\HomepageItem;
use App\Domains\Homepage\Models\HomepageSection;
use App\Domains\Taxonomy\Enums\CategoryKind;
use App\Domains\Taxonomy\Models\Category;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Relations\Relation;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;

class HomepageBuilder
{
    public const CACHE_KEY = 'home:v2';

    public function __construct(private readonly PublicArticleListings $articleListings) {}

    /**
     * @return list<array<string, mixed>>
     */
    public function build(): array
    {
        return Cache::remember(self::CACHE_KEY, now()->addSeconds(60), fn (): array => $this->buildSections());
    }

    public function invalidate(): void
    {
        Cache::forget(self::CACHE_KEY);
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function buildSections(): array
    {
        /** @var Collection<int, HomepageSection> $sections */
        $sections = HomepageSection::query()
            ->where('is_active', true)
            ->with('sourceCategory')
            ->orderBy('display_order')
            ->orderBy('id')
            ->get();

        $displayedArticleIds = [];
        $payload = [];
        $warnedBrokenCategorySection = false;

        foreach ($sections as $section) {
            if ($section->source_type === HomepageSourceType::Category) {
                $category = $section->sourceCategory;

                if (
                    $category === null
                    || ! $category->is_active
                    || $category->kind !== CategoryKind::Editorial
                ) {
                    if (! $warnedBrokenCategorySection) {
                        Log::warning('HomepageBuilder skipped a category section because its source category is missing, inactive, or not editorial.', [
                            'section_id' => (int) $section->getKey(),
                            'section_slug' => $section->slug,
                            'source_category_id' => $section->source_category_id,
                        ]);
                        $warnedBrokenCategorySection = true;
                    }

                    continue;
                }
            }

            $articles = match ($section->source_type) {
                HomepageSourceType::Manual => $this->manualArticles($section, $displayedArticleIds),
                HomepageSourceType::Latest => $this->latestArticles($section, $displayedArticleIds),
                HomepageSourceType::Category => $this->categoryArticles($section, $displayedArticleIds),
            };

            $displayedArticleIds = array_values(array_unique([
                ...$displayedArticleIds,
                ...array_map(static fn (int|string $id): int => (int) $id, $articles->modelKeys()),
            ]));

            $payload[] = [
                'id' => (int) $section->getKey(),
                'name' => $section->name,
                'slug' => $section->slug,
                'layout_type' => $section->layout_type,
                'source_type' => $section->source_type->value,
                'source_category' => $section->sourceCategory === null
                    ? null
                    : [
                        'name' => $section->sourceCategory->name,
                        'slug' => $section->sourceCategory->is_active
                            ? $section->sourceCategory->slug
                            : null,
                    ],
                'featured_article_id' => $this->featuredArticleId($section, $articles),
                'items' => $this->articleListings->toCards($articles),
            ];
        }

        return $payload;
    }

    /**
     * @param  list<int>  $excludedIds
     * @return Collection<int, Article>
     */
    private function manualArticles(HomepageSection $section, array $excludedIds): Collection
    {
        $items = HomepageItem::query()
            ->live()
            ->where('section_id', $section->getKey())
            ->whereHas('article', function (Builder $query) use ($excludedIds): void {
                if ($excludedIds !== []) {
                    $query->whereNotIn('articles.id', $excludedIds);
                }
            })
            ->with(['article' => function (Relation $relation): void {
                $query = $relation->getQuery();
                $query->publicVisible();
                $this->articleListings->selectCardFields($query);
            }])
            ->orderByDesc('is_featured')
            ->orderBy('display_order')
            ->orderBy('id')
            ->limit($this->maxItems($section))
            ->get();

        $articles = new Collection;
        foreach ($items as $item) {
            if ($item->article instanceof Article) {
                $articles->push($item->article);
            }
        }

        return $articles;
    }

    /**
     * @param  list<int>  $excludedIds
     * @return Collection<int, Article>
     */
    private function latestArticles(HomepageSection $section, array $excludedIds): Collection
    {
        $query = $this->publishedArticleQuery($excludedIds);

        return $query
            ->orderByDesc('published_at')
            ->orderByDesc('id')
            ->limit($this->maxItems($section))
            ->get();
    }

    /**
     * @param  list<int>  $excludedIds
     * @return Collection<int, Article>
     */
    private function categoryArticles(HomepageSection $section, array $excludedIds): Collection
    {
        $pinned = $this->manualArticles($section, $excludedIds);
        $remaining = max(0, $this->maxItems($section) - $pinned->count());
        $category = $section->sourceCategory;

        if (
            $remaining === 0
            || $category === null
            || ! $category->is_active
            || $category->kind !== CategoryKind::Editorial
        ) {
            return $pinned;
        }

        $categoryIds = $category->descendants()
            ->filter(fn (Category $descendant): bool => $descendant->is_active
                && $descendant->kind === CategoryKind::Editorial)
            ->modelKeys();
        $categoryIds[] = $category->getKey();
        $categoryIds = array_values(array_unique(array_map(
            static fn (int|string $id): int => (int) $id,
            $categoryIds,
        )));

        $excludedCategoryArticleIds = [
            ...$excludedIds,
            ...array_map(static fn (int|string $id): int => (int) $id, $pinned->modelKeys()),
        ];
        $query = $this->publishedArticleQuery($excludedCategoryArticleIds);
        $query->where(function (Builder $categoryQuery) use ($categoryIds): void {
            $categoryQuery
                ->whereIn('articles.category_id', $categoryIds)
                ->orWhereHas('categories', fn (Builder $categoriesQuery) => $categoriesQuery
                    ->whereIn('categories.id', $categoryIds));
        });

        return $pinned->concat(
            $query
                ->orderByDesc('published_at')
                ->orderByDesc('id')
                ->limit($remaining)
                ->get(),
        )->values();
    }

    /**
     * @param  list<int>  $excludedIds
     * @return Builder<Article>
     */
    private function publishedArticleQuery(array $excludedIds): Builder
    {
        $query = Article::query()->publicVisible();
        $this->articleListings->selectCardFields($query);

        if ($excludedIds !== []) {
            $query->whereNotIn('articles.id', $excludedIds);
        }

        return $query;
    }

    private function maxItems(HomepageSection $section): int
    {
        $configuredMaximum = max(0, $section->max_items);

        return $section->layout_type === 'lead'
            ? min(5, $configuredMaximum)
            : $configuredMaximum;
    }

    /**
     * @param  Collection<int, Article>  $articles
     */
    private function featuredArticleId(HomepageSection $section, Collection $articles): ?int
    {
        $articleIds = $articles->modelKeys();

        if ($articleIds === []) {
            return null;
        }

        $articleId = HomepageItem::query()
            ->live()
            ->where('section_id', $section->getKey())
            ->where('is_featured', true)
            ->whereIn('article_id', $articleIds)
            ->value('article_id');

        return is_numeric($articleId) ? (int) $articleId : null;
    }
}
