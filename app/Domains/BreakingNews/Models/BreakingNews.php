<?php

namespace App\Domains\BreakingNews\Models;

use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;

/**
 * @property int $article_id
 * @property int $display_order
 * @property string|null $headline_override
 * @property Carbon|null $starts_at
 * @property Carbon|null $ends_at
 * @property bool $is_active
 * @property-read Article|null $article
 */
class BreakingNews extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'article_id',
        'headline_override',
        'display_order',
        'starts_at',
        'ends_at',
        'is_active',
        'created_by',
    ];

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
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * @param  Builder<BreakingNews>  $query
     * @return Builder<BreakingNews>
     */
    public function scopeLive(Builder $query): Builder
    {
        $now = now();

        return $query
            ->where('is_active', true)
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
            'starts_at' => 'datetime',
            'ends_at' => 'datetime',
            'is_active' => 'boolean',
        ];
    }

    protected static function booted(): void
    {
        static::saved(static fn (): bool => Cache::forget('breaking:live:v1'));
        static::deleted(static fn (): bool => Cache::forget('breaking:live:v1'));
    }
}
