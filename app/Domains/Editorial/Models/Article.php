<?php

namespace App\Domains\Editorial\Models;

use App\Domains\Analytics\Models\ArticleView;
use App\Domains\BreakingNews\Models\BreakingNews;
use App\Domains\Contributors\Models\Contributor;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Engagement\Models\Comment;
use App\Domains\Homepage\Models\HomepageItem;
use App\Domains\Identity\Models\User;
use App\Domains\Media\Models\ExternalVideo;
use App\Domains\Media\Models\Media;
use App\Domains\Taxonomy\Models\ArticleCategory;
use App\Domains\Taxonomy\Models\Category;
use App\Domains\Taxonomy\Models\Tag;
use Carbon\CarbonImmutable;
use Database\Factories\ArticleFactory;
use Illuminate\Database\Eloquent\Attributes\UseFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * @property ArticleStatus $status
 * @property int $category_id
 * @property array<string, mixed>|null $body
 * @property string|null $body_plain_text
 * @property CarbonImmutable|null $claimed_at
 * @property CarbonImmutable|null $review_deadline_at
 * @property CarbonImmutable|null $scheduled_at
 * @property CarbonImmutable|null $published_at
 * @property CarbonImmutable|null $content_updated_at
 */
#[UseFactory(ArticleFactory::class)]
class Article extends Model
{
    /** @use HasFactory<ArticleFactory> */
    use HasFactory, SoftDeletes;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'author_id',
        'category_id',
        'assigned_editor_id',
        'claimed_at',
        'review_deadline_at',
        'current_version_id',
        'published_version_id',
        'pending_revision_id',
        'approved_by',
        'approved_at',
        'title',
        'slug',
        'subtitle',
        'summary',
        'body',
        'body_plain_text',
        'featured_media_id',
        'featured_image_caption',
        'featured_image_credit',
        'meta_title',
        'meta_description',
        'canonical_url',
        'is_sponsored',
        'sponsor_name',
        'status',
        'priority',
        'is_featured',
        'allow_comments',
        'published_at',
        'content_updated_at',
        'scheduled_at',
    ];

    /**
     * @return BelongsTo<User, $this>
     */
    public function author(): BelongsTo
    {
        return $this->belongsTo(User::class, 'author_id');
    }

    /**
     * @return BelongsTo<Category, $this>
     */
    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    /**
     * @return BelongsToMany<Category, $this, ArticleCategory>
     */
    public function categories(): BelongsToMany
    {
        return $this->belongsToMany(Category::class, 'article_categories')
            ->using(ArticleCategory::class)
            ->withPivot('is_primary');
    }

    /**
     * @return BelongsToMany<Tag, $this>
     */
    public function tags(): BelongsToMany
    {
        return $this->belongsToMany(Tag::class, 'article_tags');
    }

    /**
     * @return BelongsToMany<Contributor, $this>
     */
    public function authors(): BelongsToMany
    {
        return $this->belongsToMany(Contributor::class, 'article_authors')
            ->withPivot(['author_order', 'contribution'])
            ->orderByPivot('author_order');
    }

    /**
     * @return BelongsToMany<Contributor, $this>
     */
    public function firstAuthor(): BelongsToMany
    {
        return $this->authors()->limit(1);
    }

    /**
     * @return BelongsToMany<Media, $this>
     */
    public function media(): BelongsToMany
    {
        return $this->belongsToMany(Media::class, 'article_media')
            ->withPivot(['external_video_id', 'display_order', 'caption_override'])
            ->orderByPivot('display_order');
    }

    /**
     * @return BelongsToMany<ExternalVideo, $this>
     */
    public function externalVideos(): BelongsToMany
    {
        return $this->belongsToMany(ExternalVideo::class, 'article_media')
            ->withPivot(['media_id', 'display_order', 'caption_override'])
            ->orderByPivot('display_order');
    }

    /**
     * @return HasMany<ArticleLocation, $this>
     */
    public function locations(): HasMany
    {
        return $this->hasMany(ArticleLocation::class);
    }

    /**
     * @return HasMany<ArticleRevision, $this>
     */
    public function revisions(): HasMany
    {
        return $this->hasMany(ArticleRevision::class);
    }

    /**
     * @return BelongsTo<ArticleRevision, $this>
     */
    public function currentVersion(): BelongsTo
    {
        return $this->belongsTo(ArticleRevision::class, 'current_version_id');
    }

    /**
     * @return BelongsTo<ArticleRevision, $this>
     */
    public function publishedVersion(): BelongsTo
    {
        return $this->belongsTo(ArticleRevision::class, 'published_version_id');
    }

    /**
     * @return BelongsTo<ArticleRevision, $this>
     */
    public function pendingRevision(): BelongsTo
    {
        return $this->belongsTo(ArticleRevision::class, 'pending_revision_id');
    }

    /**
     * @return HasMany<ArticleWorkflow, $this>
     */
    public function workflows(): HasMany
    {
        return $this->hasMany(ArticleWorkflow::class);
    }

    /**
     * @return HasMany<Correction, $this>
     */
    public function corrections(): HasMany
    {
        return $this->hasMany(Correction::class);
    }

    /**
     * @return HasMany<Correction, $this>
     */
    public function publicCorrections(): HasMany
    {
        return $this->corrections()->where('is_public', true)->latest('created_at');
    }

    /**
     * @return HasMany<ArticleSlugHistory, $this>
     */
    public function slugHistory(): HasMany
    {
        return $this->hasMany(ArticleSlugHistory::class);
    }

    /**
     * @return HasMany<Comment, $this>
     */
    public function comments(): HasMany
    {
        return $this->hasMany(Comment::class);
    }

    /**
     * @return HasMany<Comment, $this>
     */
    public function approvedComments(): HasMany
    {
        return $this->comments()->where('status', 'approved');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function assignedEditor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_editor_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    /**
     * @return BelongsTo<Media, $this>
     */
    public function featuredMedia(): BelongsTo
    {
        return $this->belongsTo(Media::class, 'featured_media_id');
    }

    /**
     * @return HasMany<HomepageItem, $this>
     */
    public function homepageItems(): HasMany
    {
        return $this->hasMany(HomepageItem::class);
    }

    /**
     * @return HasMany<BreakingNews, $this>
     */
    public function breakingNews(): HasMany
    {
        return $this->hasMany(BreakingNews::class);
    }

    /**
     * @return HasMany<ArticleView, $this>
     */
    public function views(): HasMany
    {
        return $this->hasMany(ArticleView::class);
    }

    /**
     * @param  Builder<Article>  $query
     * @return Builder<Article>
     */
    public function scopePublished(Builder $query): Builder
    {
        return $query->where('status', ArticleStatus::Published->value);
    }

    /**
     * @param  Builder<Article>  $query
     * @return Builder<Article>
     */
    public function scopePublicVisible(Builder $query): Builder
    {
        return $query->published()->whereNull('deleted_at');
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'body' => 'array',
            'status' => ArticleStatus::class,
            'priority' => 'integer',
            'is_sponsored' => 'boolean',
            'is_featured' => 'boolean',
            'allow_comments' => 'boolean',
            'claimed_at' => 'datetime',
            'review_deadline_at' => 'datetime',
            'approved_at' => 'datetime',
            'published_at' => 'datetime',
            'content_updated_at' => 'datetime',
            'scheduled_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        static::saving(static function (self $article): void {
            if (! $article->exists || $article->isDirty('category_id')) {
                Category::assertAssignableToArticles($article->category_id);
            }
        });
    }
}
