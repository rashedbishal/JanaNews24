<?php

namespace App\Domains\Homepage\Models;

use App\Domains\Homepage\Enums\HomepageSourceType;
use App\Domains\Homepage\Services\HomepageBuilder;
use App\Domains\Taxonomy\Models\Category;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Facades\Cache;

/**
 * @property HomepageSourceType $source_type
 * @property int|null $source_category_id
 * @property int $display_order
 * @property int $max_items
 * @property bool $is_active
 * @property-read Collection<int, HomepageItem> $items
 * @property-read Category|null $sourceCategory
 */
class HomepageSection extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'slug',
        'description',
        'layout_type',
        'source_type',
        'source_category_id',
        'display_order',
        'max_items',
        'is_active',
    ];

    /**
     * @return HasMany<HomepageItem, $this>
     */
    public function items(): HasMany
    {
        return $this->hasMany(HomepageItem::class, 'section_id')->orderBy('display_order');
    }

    /**
     * @return BelongsTo<Category, $this>
     */
    public function sourceCategory(): BelongsTo
    {
        return $this->belongsTo(Category::class, 'source_category_id');
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'source_type' => HomepageSourceType::class,
            'display_order' => 'integer',
            'max_items' => 'integer',
            'is_active' => 'boolean',
        ];
    }

    protected static function booted(): void
    {
        static::saved(static fn (): bool => Cache::forget(HomepageBuilder::CACHE_KEY));
        static::deleted(static fn (): bool => Cache::forget(HomepageBuilder::CACHE_KEY));
    }
}
