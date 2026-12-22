<?php

namespace App\Domains\Taxonomy\Models;

use App\Domains\Editorial\Models\Article;
use App\Domains\Homepage\Services\HomepageBuilder;
use App\Domains\Media\Models\Media;
use App\Domains\Settings\Services\PublicSeoCache;
use App\Domains\Taxonomy\Enums\CategoryKind;
use App\Domains\Taxonomy\Exceptions\ProtectedSystemViewCategoryException;
use App\Domains\Taxonomy\Services\NavigationBuilder;
use Database\Factories\CategoryFactory;
use Illuminate\Database\Eloquent\Attributes\UseFactory;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\Cache;
use Illuminate\Validation\ValidationException;

/**
 * @property CategoryKind $kind
 */
#[UseFactory(CategoryFactory::class)]
class Category extends Model
{
    /** @use HasFactory<CategoryFactory> */
    use HasFactory;

    use SoftDeletes;

    private static bool $bypassSystemGuard = false;

    /**
     * @template TReturn
     *
     * @param  callable(): TReturn  $callback
     * @return TReturn
     */
    public static function withoutSystemGuard(callable $callback): mixed
    {
        $previous = self::$bypassSystemGuard;
        self::$bypassSystemGuard = true;

        try {
            return $callback();
        } finally {
            self::$bypassSystemGuard = $previous;
        }
    }

    public function isSystemView(): bool
    {
        $rawKind = $this->exists
            ? $this->getRawOriginal('kind')
            : $this->getAttribute('kind');

        if ($rawKind instanceof CategoryKind) {
            return $rawKind === CategoryKind::SystemView;
        }

        return (string) $rawKind === CategoryKind::SystemView->value;
    }

    /**
     * @var list<string>
     */
    protected $fillable = [
        'parent_id',
        'name',
        'name_en',
        'slug',
        'description',
        'image_media_id',
        'kind',
        'route_key',
        'show_in_menu',
        'display_order',
        'is_active',
    ];

    /**
     * @return BelongsTo<Category, $this>
     */
    public function parent(): BelongsTo
    {
        return $this->belongsTo(self::class, 'parent_id');
    }

    /**
     * @return HasMany<Category, $this>
     */
    public function children(): HasMany
    {
        return $this->hasMany(self::class, 'parent_id')->orderBy('display_order');
    }

    /**
     * @return Collection<int, Category>
     */
    public function descendants(): Collection
    {
        $descendants = new Collection;

        if (! $this->exists || $this->getKey() === null) {
            return $descendants;
        }

        $visited = [$this->getKey()];
        $frontier = $visited;

        while ($frontier !== []) {
            $children = self::query()
                ->whereIn('parent_id', $frontier)
                ->whereNotIn('id', $visited)
                ->get();

            if ($children->isEmpty()) {
                break;
            }

            $descendants = $descendants->merge($children);
            $frontier = $children->modelKeys();
            $visited = [...$visited, ...$frontier];
        }

        return $descendants;
    }

    /**
     * @return Collection<int, Category>
     */
    public function ancestors(): Collection
    {
        if (! $this->exists || $this->getKey() === null) {
            return new Collection;
        }

        $categories = self::query()
            ->get(['id', 'parent_id', 'name', 'slug', 'kind', 'is_active']);
        $byId = $categories->keyBy(static fn (Category $category): int => (int) $category->getKey());
        $path = [];
        $category = $byId->get((int) $this->getKey());

        while ($category instanceof Category) {
            array_unshift($path, $category);
            $parentId = $category->getAttribute('parent_id');
            $category = $parentId === null
                ? null
                : $byId->get((int) $parentId);
        }

        return new Collection($path);
    }

    /**
     * @return BelongsTo<Media, $this>
     */
    public function image(): BelongsTo
    {
        return $this->belongsTo(Media::class, 'image_media_id');
    }

    /**
     * @return BelongsToMany<Article, $this, ArticleCategory>
     */
    public function articles(): BelongsToMany
    {
        return $this->belongsToMany(Article::class, 'article_categories')
            ->using(ArticleCategory::class)
            ->withPivot('is_primary');
    }

    public function hasArticleUsage(): bool
    {
        return $this->articles()->exists()
            || Article::query()->where('category_id', $this->getKey())->exists();
    }

    public static function assertAssignableToArticles(int|string|null $categoryId, string $field = 'category_id'): void
    {
        if (
            $categoryId !== null
            && self::query()
                ->whereKey($categoryId)
                ->where('kind', CategoryKind::SystemView->value)
                ->exists()
        ) {
            throw ValidationException::withMessages([
                $field => __('admin.categories.system_view_cannot_assign_article'),
            ]);
        }
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'kind' => CategoryKind::class,
            'show_in_menu' => 'boolean',
            'display_order' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    protected static function booted(): void
    {
        static::saving(static function (self $category): void {
            if (self::$bypassSystemGuard || ! $category->exists) {
                return;
            }

            if ((string) $category->getRawOriginal('kind') !== CategoryKind::SystemView->value) {
                return;
            }

            $originalKind = (string) $category->getRawOriginal('kind');
            $rawNewKind = $category->getAttribute('kind');
            $newKind = $rawNewKind instanceof CategoryKind
                ? $rawNewKind->value
                : (string) $rawNewKind;
            $originalRouteKey = $category->getRawOriginal('route_key');
            $newRouteKey = $category->getAttribute('route_key');
            $originalParentId = $category->getRawOriginal('parent_id');
            $newParentId = $category->getAttribute('parent_id');

            $kindChanged = $originalKind !== $newKind;
            $routeKeyChanged = $originalRouteKey !== $newRouteKey;
            $parentChanged = ($originalParentId === null ? null : (int) $originalParentId)
                !== ($newParentId === null ? null : (int) $newParentId);

            if ($kindChanged || $routeKeyChanged || $parentChanged) {
                throw new ProtectedSystemViewCategoryException(
                    __('admin.categories.system_view_field_locked'),
                );
            }
        });
        static::deleting(static function (self $category): void {
            if (self::$bypassSystemGuard) {
                return;
            }

            if ((string) $category->getRawOriginal('kind') === CategoryKind::SystemView->value) {
                throw new ProtectedSystemViewCategoryException(
                    __('admin.categories.system_view_cannot_delete'),
                );
            }
        });
        static::saved(static function (self $category): void {
            Cache::forget(NavigationBuilder::CACHE_KEY);
            Cache::forget(HomepageBuilder::CACHE_KEY);
            app(PublicSeoCache::class)->invalidate();
        });
        static::deleted(static function (self $category): void {
            Cache::forget(NavigationBuilder::CACHE_KEY);
            Cache::forget(HomepageBuilder::CACHE_KEY);
            app(PublicSeoCache::class)->invalidate();
        });
    }
}
