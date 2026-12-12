<?php

namespace App\Domains\Editorial\Models;

use App\Domains\Editorial\Enums\ChangeType;
use App\Domains\Editorial\Enums\RevisionStatus;
use App\Domains\Identity\Models\User;
use App\Domains\Media\Models\Media;
use App\Domains\Taxonomy\Models\Category;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use LogicException;

/**
 * @property array<string, mixed>|null $body
 * @property array<string, mixed>|null $flag_reasons
 * @property array<string, mixed>|null $categories_snapshot
 * @property array<string, mixed>|null $tags_snapshot
 * @property array<string, mixed>|null $authors_snapshot
 * @property array<string, mixed>|null $media_snapshot
 * @property array<string, mixed>|null $locations_snapshot
 * @property RevisionStatus $status
 * @property ChangeType $change_type
 * @property int $version_number
 * @property CarbonImmutable|null $submitted_at
 * @property CarbonImmutable|null $created_at
 * @property CarbonImmutable|null $scheduled_at
 * @property CarbonImmutable|null $approved_at
 * @property CarbonImmutable|null $published_at
 */
class ArticleRevision extends Model
{
    /**
     * @var list<string>
     */
    protected $fillable = [
        'article_id',
        'version_number',
        'based_on_revision_id',
        'status',
        'change_type',
        'auto_flagged_material',
        'flag_reasons',
        'classified_by',
        'classified_at',
        'classification_remarks',
        'edited_by',
        'title',
        'slug',
        'subtitle',
        'summary',
        'body',
        'body_plain_text',
        'category_id',
        'featured_media_id',
        'featured_image_caption',
        'featured_image_credit',
        'meta_title',
        'meta_description',
        'canonical_url',
        'is_sponsored',
        'sponsor_name',
        'categories_snapshot',
        'tags_snapshot',
        'authors_snapshot',
        'media_snapshot',
        'locations_snapshot',
        'change_summary',
        'submitted_at',
        'approved_by',
        'approved_at',
        'scheduled_at',
        'published_by',
        'published_at',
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
    public function editor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'edited_by');
    }

    /**
     * @return BelongsTo<ArticleRevision, $this>
     */
    public function basedOn(): BelongsTo
    {
        return $this->belongsTo(self::class, 'based_on_revision_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function publisher(): BelongsTo
    {
        return $this->belongsTo(User::class, 'published_by');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function classifier(): BelongsTo
    {
        return $this->belongsTo(User::class, 'classified_by');
    }

    /**
     * @return BelongsTo<Category, $this>
     */
    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    /**
     * @return BelongsTo<Media, $this>
     */
    public function featuredMedia(): BelongsTo
    {
        return $this->belongsTo(Media::class, 'featured_media_id');
    }

    protected static function booted(): void
    {
        static::saving(function (self $revision): void {
            if (! $revision->exists || $revision->isDirty('category_id')) {
                Category::assertAssignableToArticles($revision->category_id);
            }

            if (! $revision->exists || $revision->getRawOriginal('status') === RevisionStatus::Draft->value) {
                return;
            }

            if ($revision->isDirty(self::contentColumns())) {
                throw new LogicException('Only draft revisions may have their content changed.');
            }
        });
    }

    /**
     * @return list<string>
     */
    private static function contentColumns(): array
    {
        return [
            'title',
            'slug',
            'subtitle',
            'summary',
            'body',
            'body_plain_text',
            'category_id',
            'featured_media_id',
            'featured_image_caption',
            'featured_image_credit',
            'meta_title',
            'meta_description',
            'canonical_url',
            'is_sponsored',
            'sponsor_name',
            'categories_snapshot',
            'tags_snapshot',
            'authors_snapshot',
            'media_snapshot',
            'locations_snapshot',
            'change_summary',
        ];
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'version_number' => 'integer',
            'status' => RevisionStatus::class,
            'change_type' => ChangeType::class,
            'auto_flagged_material' => 'boolean',
            'flag_reasons' => 'array',
            'body' => 'array',
            'categories_snapshot' => 'array',
            'tags_snapshot' => 'array',
            'authors_snapshot' => 'array',
            'media_snapshot' => 'array',
            'locations_snapshot' => 'array',
            'is_sponsored' => 'boolean',
            'classified_at' => 'datetime',
            'submitted_at' => 'datetime',
            'approved_at' => 'datetime',
            'scheduled_at' => 'datetime',
            'published_at' => 'datetime',
        ];
    }
}
