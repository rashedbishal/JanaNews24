<?php

namespace App\Domains\Homepage\Models;

use App\Domains\Editorial\Models\Article;
use App\Domains\Homepage\Services\HomepageBuilder;
use App\Domains\Identity\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;

/**
 * @property int $section_id
 * @property int $article_id
 * @property int $display_order
 * @property bool $is_featured
 * @property Carbon|null $starts_at
 * @property Carbon|null $ends_at
 * @property-read Article|null $article
 */
class HomepageItem extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'section_id',
        'article_id',
        'display_order',
        'is_featured',
        'starts_at',
        'ends_at',
        'added_by',
    ];

    /**
     * @return BelongsTo<HomepageSection, $this>
     */
    public function section(): BelongsTo
    {
        return $this->belongsTo(HomepageSection::class, 'section_id');
    }

    /**
     * @return BelongsTo<Article, $this>
     */
    public function article(): BelongsTo
    {
        return $this->belongsTo(Article::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function addedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'added_by');
    }

    /**
     * @param  Builder<HomepageItem>  $query
     * @return Builder<HomepageItem>
     */
    public function scopeLive(Builder $query): Builder
    {
        $now = now();

        return $query
            ->whereHas('section', fn (Builder $sectionQuery) => $sectionQuery->where('is_active', true))
            ->whereHas('article', fn (Builder $articleQuery) => $articleQuery->publicVisible())
            ->where(fn (Builder $dateQuery) => $dateQuery
                ->whereNull('starts_at')
                ->orWhere('starts_at', '<=', $now))
            ->where(fn (Builder $dateQuery) => $dateQuery
                ->whereNull('ends_at')
                ->orWhere('ends_at', '>=', $now));
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'display_order' => 'integer',
            'is_featured' => 'boolean',
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        static::saved(static fn (): bool => Cache::forget(HomepageBuilder::CACHE_KEY));
        static::deleted(static fn (): bool => Cache::forget(HomepageBuilder::CACHE_KEY));
    }
}
