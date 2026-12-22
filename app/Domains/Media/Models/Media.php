<?php

namespace App\Domains\Media\Models;

use App\Domains\Advertising\Models\Advertisement;
use App\Domains\Contributors\Models\Contributor;
use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Models\User;
use App\Domains\Media\Enums\MediaType;
use App\Domains\Settings\Services\LoginBackgroundResolver;
use Database\Factories\MediaFactory;
use Illuminate\Database\Eloquent\Attributes\UseFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Filesystem\FilesystemAdapter;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Storage;
use InvalidArgumentException;

/**
 * @property array<string, string>|null $variants
 * @property-read string $url
 * @property MediaType $media_type
 */
#[UseFactory(MediaFactory::class)]
class Media extends Model
{
    /** @use HasFactory<MediaFactory> */
    use HasFactory, SoftDeletes;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'uploaded_by',
        'original_name',
        'file_name',
        'disk',
        'storage_path',
        'mime_type',
        'file_extension',
        'file_size',
        'width',
        'height',
        'duration_seconds',
        'variants',
        'alt_text',
        'caption',
        'credit',
        'media_type',
        'checksum',
    ];

    /**
     * @return BelongsTo<User, $this>
     */
    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }

    /**
     * @return HasMany<Article, $this>
     */
    public function featuredArticles(): HasMany
    {
        return $this->hasMany(Article::class, 'featured_media_id');
    }

    /**
     * @return HasMany<Contributor, $this>
     */
    public function contributorProfiles(): HasMany
    {
        return $this->hasMany(Contributor::class, 'profile_media_id');
    }

    /**
     * @return HasMany<Gallery, $this>
     */
    public function galleryCovers(): HasMany
    {
        return $this->hasMany(Gallery::class, 'cover_media_id');
    }

    /**
     * @return HasMany<GalleryItem, $this>
     */
    public function galleryItems(): HasMany
    {
        return $this->hasMany(GalleryItem::class);
    }

    /**
     * @return BelongsToMany<Gallery, $this>
     */
    public function galleries(): BelongsToMany
    {
        return $this->belongsToMany(Gallery::class, 'gallery_items')
            ->withPivot(['caption', 'display_order']);
    }

    /**
     * @return HasMany<Advertisement, $this>
     */
    public function advertisements(): HasMany
    {
        return $this->hasMany(Advertisement::class);
    }

    public function getUrlAttribute(): string
    {
        return $this->urlForPath($this->storage_path);
    }

    public function variantUrl(int $width): string
    {
        $variants = $this->getAttribute('variants');
        $path = is_array($variants) ? ($variants[(string) $width] ?? null) : null;

        if (! is_string($path) || $path === '') {
            throw new InvalidArgumentException("No media variant exists for width {$width}.");
        }

        return $this->urlForPath($path);
    }

    /**
     * @return array<int|string, string>
     */
    public function variantUrls(): array
    {
        $variants = $this->getAttribute('variants');
        if (! is_array($variants)) {
            return [];
        }

        $urls = [];
        foreach ($variants as $width => $path) {
            if (
                ! ctype_digit((string) $width)
                || ! is_string($path)
                || $path === ''
            ) {
                continue;
            }

            $urls[(string) $width] = $this->urlForPath($path);
        }

        return $urls;
    }

    /**
     * What a page needs to show this picture without downloading more than it
     * must: a default address, a list of sizes for the browser to choose from,
     * and the real dimensions so the page can reserve the space.
     *
     * @return array{url: string, srcset: string|null, width: int|null, height: int|null}
     */
    public function responsiveImage(int $preferredWidth): array
    {
        $sources = [];

        foreach ([320, 640, 1024, 1600] as $width) {
            if ($this->hasVariant($width)) {
                $sources[] = $this->variantUrl($width)." {$width}w";
            }
        }

        return [
            'url' => $this->hasVariant($preferredWidth)
                ? $this->variantUrl($preferredWidth)
                : $this->url,
            'srcset' => $sources === [] ? null : implode(', ', $sources),
            'width' => $this->width,
            'height' => $this->height,
        ];
    }

    public function hasVariant(int $width): bool
    {
        $variants = $this->getAttribute('variants');

        return is_array($variants) && isset($variants[(string) $width]);
    }

    public function urlForPath(string $path): string
    {
        /** @var FilesystemAdapter $disk */
        $disk = Storage::disk($this->disk);

        return $disk->url($path);
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'file_size' => 'integer',
            'width' => 'integer',
            'height' => 'integer',
            'duration_seconds' => 'integer',
            'variants' => 'array',
            'media_type' => MediaType::class,
        ];
    }

    protected static function booted(): void
    {
        static::saved(static function (): void {
            Cache::forget(LoginBackgroundResolver::CACHE_KEY);
        });
        static::deleted(static function (): void {
            Cache::forget(LoginBackgroundResolver::CACHE_KEY);
        });
        static::restored(static function (): void {
            Cache::forget(LoginBackgroundResolver::CACHE_KEY);
        });
    }
}
