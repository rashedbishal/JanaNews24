<?php

namespace App\Domains\Editorial\Models;

use App\Domains\Identity\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use LogicException;

/**
 * @property CarbonImmutable|null $created_at
 */
class ArticleWorkflow extends Model
{
    public $timestamps = false;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'article_id',
        'revision_id',
        'actor_id',
        'from_status',
        'to_status',
        'action',
        'remarks',
        'created_at',
    ];

    /**
     * @return BelongsTo<Article, $this>
     */
    public function article(): BelongsTo
    {
        return $this->belongsTo(Article::class);
    }

    /**
     * @return BelongsTo<ArticleRevision, $this>
     */
    public function revision(): BelongsTo
    {
        return $this->belongsTo(ArticleRevision::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function actor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'actor_id');
    }

    protected static function booted(): void
    {
        static::updating(static function (): never {
            throw new LogicException('Article workflow records are append-only.');
        });

        static::deleting(static function (): never {
            throw new LogicException('Article workflow records are append-only.');
        });
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'created_at' => 'datetime',
        ];
    }
}
