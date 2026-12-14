<?php

namespace App\Domains\Media\Actions;

use App\Domains\Media\Jobs\GenerateImageVariants;
use App\Domains\Media\Models\Media;
use App\Domains\Media\Services\ImageSanitizer;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection as EloquentCollection;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use RuntimeException;
use Throwable;

class ConvertLegacyMediaToWebp
{
    public function __construct(private readonly ImageSanitizer $imageSanitizer) {}

    public function handle(bool $apply): int
    {
        $legacyImages = $this->legacyImages();

        if (! $apply) {
            return $legacyImages->count();
        }

        $converted = 0;
        $legacyImages->chunkById(50, function (EloquentCollection $mediaItems) use (&$converted): void {
            foreach ($mediaItems as $media) {
                $this->convert($media);
                $converted++;
            }
        });

        return $converted;
    }

    /**
     * @return Builder<Media>
     */
    private function legacyImages(): Builder
    {
        return Media::query()
            ->where('media_type', 'image')
            ->where(static function (Builder $query): void {
                $query->where('file_extension', '<>', 'webp')
                    ->orWhere('mime_type', '<>', 'image/webp');
            })
            ->orderBy('id');
    }

    private function convert(Media $media): void
    {
        $disk = Storage::disk($media->disk);
        $sourceStream = $disk->readStream($media->storage_path);

        if (! is_resource($sourceStream)) {
            throw new RuntimeException("Could not read legacy media [{$media->getKey()}].");
        }

        $sourcePath = tempnam(sys_get_temp_dir(), 'jananews-legacy-');

        if (! is_string($sourcePath)) {
            fclose($sourceStream);

            throw new RuntimeException('Could not create a temporary legacy image file.');
        }

        $convertedPath = null;
        $newStoragePath = null;

        try {
            $sourceTarget = fopen($sourcePath, 'wb');

            if (! is_resource($sourceTarget)) {
                throw new RuntimeException('Could not open a temporary legacy image file.');
            }

            try {
                $copiedBytes = stream_copy_to_stream($sourceStream, $sourceTarget);
            } finally {
                fclose($sourceStream);
                fclose($sourceTarget);
            }

            if (! is_int($copiedBytes) || $copiedBytes <= 0) {
                throw new RuntimeException("Legacy media [{$media->getKey()}] is empty or unreadable.");
            }

            $mimeType = (new \finfo(FILEINFO_MIME_TYPE))->file($sourcePath);
            $extensions = [
                'image/jpeg' => ['jpg', 'jpeg'],
                'image/png' => ['png'],
                'image/webp' => ['webp'],
                'image/gif' => ['gif'],
            ];
            $extension = strtolower($media->file_extension);

            if (
                ! is_string($mimeType)
                || ! isset($extensions[$mimeType])
                || ! in_array($extension, $extensions[$mimeType], true)
                || $media->mime_type !== $mimeType
            ) {
                throw new RuntimeException("Legacy media [{$media->getKey()}] has inconsistent MIME metadata.");
            }

            $this->imageSanitizer->imageDimensions($sourcePath, $mimeType);
            $convertedPath = $this->imageSanitizer->convertToWebp($sourcePath, $extension);
            $convertedMimeType = (new \finfo(FILEINFO_MIME_TYPE))->file($convertedPath);
            $imageSize = getimagesize($convertedPath);
            $storedSize = filesize($convertedPath);
            $checksum = hash_file('sha256', $sourcePath);

            if (
                $convertedMimeType !== 'image/webp'
                || $imageSize === false
                || $imageSize['mime'] !== 'image/webp'
                || ! is_int($storedSize)
                || $storedSize <= 0
                || ! is_string($checksum)
            ) {
                throw new RuntimeException("Legacy media [{$media->getKey()}] could not be converted to WebP.");
            }

            $fileName = Str::uuid().'.webp';
            $directory = dirname($media->storage_path);
            $newStoragePath = ($directory === '.' ? '' : "{$directory}/").$fileName;
            $oldUrl = $media->url;
            $newUrl = $media->urlForPath($newStoragePath);

            try {
                $convertedStream = fopen($convertedPath, 'rb');

                if (! is_resource($convertedStream)) {
                    throw new RuntimeException('Could not open the converted legacy image.');
                }

                try {
                    $written = $disk->writeStream(
                        $newStoragePath,
                        $convertedStream,
                        ['visibility' => 'public'],
                    );
                } finally {
                    fclose($convertedStream);
                }

                if (! $written) {
                    throw new RuntimeException("Could not store converted legacy media [{$media->getKey()}].");
                }

                DB::transaction(function () use (
                    $checksum,
                    $imageSize,
                    $media,
                    $newStoragePath,
                    $newUrl,
                    $oldUrl,
                    $fileName,
                    $storedSize,
                ): void {
                    $this->rewriteArticleImageUrls(
                        (int) $media->getKey(),
                        $oldUrl,
                        $newUrl,
                    );

                    $media->forceFill([
                        'file_name' => $fileName,
                        'storage_path' => $newStoragePath,
                        'mime_type' => 'image/webp',
                        'file_extension' => 'webp',
                        'file_size' => $storedSize,
                        'width' => $imageSize[0],
                        'height' => $imageSize[1],
                        'variants' => null,
                        'checksum' => $checksum,
                    ])->save();
                });
            } catch (Throwable $exception) {
                if ($disk->exists($newStoragePath) && ! $disk->delete($newStoragePath)) {
                    Log::error('Failed to remove a converted legacy image after its transaction failed.', [
                        'media_id' => $media->getKey(),
                        'storage_path' => $newStoragePath,
                        'exception' => $exception,
                    ]);
                }

                throw $exception;
            }

            if ($media->getRawOriginal('variants') === null) {
                GenerateImageVariants::dispatch((int) $media->getKey())->afterCommit();
            }
        } finally {
            if (is_resource($sourceStream)) {
                fclose($sourceStream);
            }

            if ($convertedPath !== null) {
                $this->removeTemporaryFile($convertedPath);
            }

            $this->removeTemporaryFile($sourcePath);
        }
    }

    private function rewriteArticleImageUrls(int $mediaId, string $oldUrl, string $newUrl): void
    {
        DB::table('articles')
            ->select(['id', 'body'])
            ->whereNotNull('body')
            ->orderBy('id')
            ->chunkById(100, function (Collection $articles) use ($mediaId, $oldUrl, $newUrl): void {
                foreach ($articles as $article) {
                    $body = json_decode((string) $article->body, true, 512, JSON_THROW_ON_ERROR);

                    if (! is_array($body)) {
                        throw new RuntimeException("Article [{$article->id}] has invalid TipTap content.");
                    }

                    if (! $this->replaceImageSource($body, $mediaId, $oldUrl, $newUrl)) {
                        continue;
                    }

                    DB::table('articles')
                        ->where('id', $article->id)
                        ->update([
                            'body' => json_encode(
                                $body,
                                JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES,
                            ),
                        ]);
                }
            });
    }

    /**
     * @param  array<string, mixed>  $node
     */
    private function replaceImageSource(
        array &$node,
        int $mediaId,
        string $oldUrl,
        string $newUrl,
    ): bool {
        $changed = false;
        $attributes = $node['attrs'] ?? null;

        if (
            ($node['type'] ?? null) === 'image'
            && is_array($attributes)
            && ($attributes['mediaId'] ?? null) === $mediaId
            && ($attributes['src'] ?? null) === $oldUrl
        ) {
            $node['attrs']['src'] = $newUrl;
            $changed = true;
        }

        $content = $node['content'] ?? [];

        if (is_array($content)) {
            foreach ($content as &$child) {
                if (is_array($child)) {
                    $changed = $this->replaceImageSource(
                        $child,
                        $mediaId,
                        $oldUrl,
                        $newUrl,
                    ) || $changed;
                }
            }

            unset($child);
            $node['content'] = $content;
        }

        return $changed;
    }

    private function removeTemporaryFile(string $path): void
    {
        if (is_file($path) && ! unlink($path)) {
            Log::warning('Failed to remove a temporary legacy media file.', [
                'temporary_path' => $path,
            ]);
        }
    }
}
