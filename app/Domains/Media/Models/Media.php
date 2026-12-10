<?php

namespace App\Domains\Media\Models;

use App\Domains\Advertising\Models\Advertisement;
use App\Domains\Contributors\Models\Contributor;
use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Models\User;
use App\Domains\Media\Enums\MediaType;
use App\Domains\Readers\Models\Reader as RegisteredReader;
use Database\Factories\MediaFactory;
use Illuminate\Contracts\Filesystem\Cloud;
use Illuminate\Contracts\Filesystem\Filesystem;
use Illuminate\Database\Eloquent\Attributes\UseFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Facades\Storage;
use InvalidArgumentException;
use LogicException;

/**
 * @property array<string, string>|null $variants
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
        'uploaded_by_reader_id',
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
     * @return BelongsTo<RegisteredReader, $this>
     */
    public function readerUploader(): BelongsTo
    {
        return $this->belongsTo(RegisteredReader::class, 'uploaded_by_reader_id');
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

    private function urlForPath(string $path): string
    {
        return $this->urlDisk(Storage::disk($this->disk))->url($path);
    }

    private function urlDisk(Filesystem $disk): Cloud
    {
        if (! $disk instanceof Cloud) {
            throw new LogicException('The configured media disk does not support URL generation.');
        }

        return $disk;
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
}
