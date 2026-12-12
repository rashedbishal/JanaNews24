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
class Correction extends Model
{
    public $timestamps = false;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'article_id',
        'revision_id',
        'corrected_by',
        'correction_note',
        'previous_text',
        'corrected_text',
        'is_public',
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
    public function correctedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'corrected_by');
    }

    protected static function booted(): void
    {
        static::updating(static function (): never {
            throw new LogicException('Correction records are append-only.');
        });

        static::deleting(static function (): never {
            throw new LogicException('Correction records are append-only.');
        });
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'is_public' => 'boolean',
            'created_at' => 'datetime',
        ];
    }
}
