<?php

namespace App\Domains\Contributors\Models;

use App\Domains\Contributors\Enums\ContributorType;
use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Models\User;
use App\Domains\Media\Models\Media;
use App\Domains\Settings\Services\PublicSeoCache;
use Database\Factories\ContributorFactory;
use Illuminate\Database\Eloquent\Attributes\UseFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * @property ContributorType $contributor_type
 */
#[UseFactory(ContributorFactory::class)]
class Contributor extends Model
{
    /** @use HasFactory<ContributorFactory> */
    use HasFactory, SoftDeletes;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'user_id',
        'name',
        'name_en',
        'slug',
        'designation',
        'bio',
        'profile_media_id',
        'contributor_type',
        'is_active',
    ];

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return BelongsTo<Media, $this>
     */
    public function profileMedia(): BelongsTo
    {
        return $this->belongsTo(Media::class, 'profile_media_id');
    }

    /**
     * @return BelongsToMany<Article, $this>
     */
    public function articles(): BelongsToMany
    {
        return $this->belongsToMany(Article::class, 'article_authors')
            ->withPivot(['author_order', 'contribution'])
            ->orderByPivot('author_order');
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'contributor_type' => ContributorType::class,
            'is_active' => 'boolean',
        ];
    }

    protected static function booted(): void
    {
        static::saved(static function (): void {
            app(PublicSeoCache::class)->invalidate();
        });
        static::deleted(static function (): void {
            app(PublicSeoCache::class)->invalidate();
        });
    }
}
