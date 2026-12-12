<?php

namespace App\Domains\Media\Models;

use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Models\User;
use App\Domains\Media\Enums\VideoProvider;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * @property VideoProvider $provider
 * @property string $provider_video_id
 */
class ExternalVideo extends Model
{
    use SoftDeletes;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'provider',
        'provider_video_id',
        'original_url',
        'embed_url',
        'title',
        'description',
        'thumbnail_media_id',
        'duration_seconds',
        'caption',
        'credit',
        'created_by',
    ];

    /**
     * @return BelongsTo<Media, $this>
     */
    public function thumbnail(): BelongsTo
    {
        return $this->belongsTo(Media::class, 'thumbnail_media_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * @return BelongsToMany<Article, $this>
     */
    public function articles(): BelongsToMany
    {
        return $this->belongsToMany(Article::class, 'article_media', 'external_video_id', 'article_id');
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'provider' => VideoProvider::class,
            'duration_seconds' => 'integer',
        ];
    }
}
