<?php

namespace App\Domains\Engagement\Models;

use App\Domains\Editorial\Models\Article;
use App\Domains\Engagement\Enums\CommentStatus;
use App\Domains\Identity\Models\User;
use App\Domains\Readers\Models\Reader;
use Database\Factories\CommentFactory;
use Illuminate\Database\Eloquent\Attributes\UseFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * @property int $article_id
 * @property int|null $parent_id
 * @property string|null $guest_name
 * @property string|null $guest_email
 * @property string $body
 * @property CommentStatus $status
 * @property string|null $moderation_note
 * @property-read Article $article
 * @property-read Comment|null $parent
 * @property-read Reader|null $reader
 * @property-read User|null $moderator
 */
#[UseFactory(CommentFactory::class)]
class Comment extends Model
{
    /** @use HasFactory<CommentFactory> */
    use HasFactory;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'article_id',
        'parent_id',
        'reader_id',
        'guest_name',
        'guest_email',
        'body',
        'status',
        'ip_hash',
        'user_agent',
        'moderated_by',
        'moderated_at',
        'moderation_note',
    ];

    /**
     * @return BelongsTo<Article, $this>
     */
    public function article(): BelongsTo
    {
        return $this->belongsTo(Article::class);
    }

    /**
     * @return BelongsTo<Comment, $this>
     */
    public function parent(): BelongsTo
    {
        return $this->belongsTo(self::class, 'parent_id');
    }

    /**
     * @return HasMany<Comment, $this>
     */
    public function replies(): HasMany
    {
        return $this->hasMany(self::class, 'parent_id');
    }

    /**
     * @return BelongsTo<Reader, $this>
     */
    public function reader(): BelongsTo
    {
        return $this->belongsTo(Reader::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function moderator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'moderated_by');
    }

    /**
     * @param  Builder<Comment>  $query
     * @return Builder<Comment>
     */
    public function scopeApproved(Builder $query): Builder
    {
        return $query->where('status', CommentStatus::Approved->value);
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'status' => CommentStatus::class,
            'moderated_at' => 'datetime',
        ];
    }
}
