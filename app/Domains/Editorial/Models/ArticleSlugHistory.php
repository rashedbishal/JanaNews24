<?php

namespace App\Domains\Editorial\Models;

use App\Domains\Identity\Models\User;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use LogicException;

class ArticleSlugHistory extends Model
{
    public $timestamps = false;

    protected $table = 'article_slug_history';

    /**
     * @var list<string>
     */
    protected $fillable = [
        'article_id',
        'old_slug',
        'new_slug',
        'changed_by',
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
     * @return BelongsTo<User, $this>
     */
    public function changedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'changed_by');
    }

    protected static function booted(): void
    {
        static::updating(static function (): never {
            throw new LogicException('Article slug history records are append-only.');
        });

        static::deleting(static function (): never {
            throw new LogicException('Article slug history records are append-only.');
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
