<?php

namespace App\Domains\Taxonomy\Models;

use App\Domains\Editorial\Models\Article;
use App\Domains\Media\Models\Media;
use App\Domains\Taxonomy\Enums\CategoryKind;
use Database\Factories\CategoryFactory;
use Illuminate\Database\Eloquent\Attributes\UseFactory;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[UseFactory(CategoryFactory::class)]
class Category extends Model
{
    /** @use HasFactory<CategoryFactory> */
    use HasFactory;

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
     * @return BelongsTo<Media, $this>
     */
    public function image(): BelongsTo
    {
        return $this->belongsTo(Media::class, 'image_media_id');
    }

    /**
     * @return BelongsToMany<Article, $this>
     */
    public function articles(): BelongsToMany
    {
        return $this->belongsToMany(Article::class, 'article_categories')
            ->withPivot('is_primary');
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
}
