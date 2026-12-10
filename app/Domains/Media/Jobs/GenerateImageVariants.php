<?php

namespace App\Domains\Media\Jobs;

use App\Domains\Media\Enums\MediaType;
use App\Domains\Media\Models\Media;
use GdImage;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use RuntimeException;
use Throwable;

class GenerateImageVariants implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public function __construct(public readonly int $mediaId) {}

    public function handle(): void
    {
        $media = Media::query()->whereKey($this->mediaId)->first();

        if (
            $media === null
            || MediaType::from((string) $media->getRawOriginal('media_type')) !== MediaType::Image
        ) {
            return;
        }

        $diskName = $media->disk;
        $disk = Storage::disk($diskName);
        $sourceContents = $disk->get($media->storage_path);

        if (! is_string($sourceContents)) {
            throw new RuntimeException("Could not read source media [{$media->getKey()}].");
        }

        $source = imagecreatefromstring($sourceContents);

        if (! $source instanceof GdImage) {
            throw new RuntimeException("Could not decode source media [{$media->getKey()}].");
        }

        if (! function_exists('imagewebp')) {
            imagedestroy($source);

            throw new RuntimeException('GD WebP encoding is unavailable.');
        }

        $sourceWidth = imagesx($source);
        $sourceHeight = imagesy($source);
        $directory = dirname($media->storage_path);
        $baseName = pathinfo($media->storage_path, PATHINFO_FILENAME);
        $variants = [];
        $writtenPaths = [];

        try {
            foreach ([320, 640, 1024, 1600] as $width) {
                if ($sourceWidth < $width) {
                    continue;
                }

                $height = max(1, (int) round($sourceHeight * ($width / $sourceWidth)));
                $resized = imagecreatetruecolor($width, $height);

                if (! $resized instanceof GdImage) {
                    throw new RuntimeException("Could not allocate {$width}px image variant.");
                }

                try {
                    imagealphablending($resized, false);
                    imagesavealpha($resized, true);
                    $transparent = imagecolorallocatealpha($resized, 0, 0, 0, 127);

                    if ($transparent === false) {
                        throw new RuntimeException('Could not allocate a transparent image color.');
                    }

                    imagefill($resized, 0, 0, $transparent);
                    imagecopyresampled(
                        $resized,
                        $source,
                        0,
                        0,
                        0,
                        0,
                        $width,
                        $height,
                        $sourceWidth,
                        $sourceHeight,
                    );

                    $webpPath = "{$directory}/{$baseName}-{$width}.webp";
                    $writtenPaths[] = $webpPath;
                    $this->writeImage($resized, $webpPath, 'webp', $diskName);
                    $variants[(string) $width] = $webpPath;

                    if ($width === 1024) {
                        $jpegPath = "{$directory}/{$baseName}-1024.jpg";
                        $jpeg = $this->makeJpegCanvas($resized);

                        try {
                            $writtenPaths[] = $jpegPath;
                            $this->writeImage($jpeg, $jpegPath, 'jpeg', $diskName);
                        } finally {
                            imagedestroy($jpeg);
                        }

                        $variants['1024_jpeg'] = $jpegPath;
                    }
                } finally {
                    imagedestroy($resized);
                }
            }

            $media->forceFill(['variants' => $variants])->save();
        } catch (Throwable $exception) {
            foreach ($writtenPaths as $path) {
                if (! $disk->delete($path)) {
                    Log::error('Failed to remove a partial image variant after processing failed.', [
                        'storage_path' => $path,
                        'exception' => $exception,
                    ]);
                }
            }

            throw $exception;
        } finally {
            imagedestroy($source);
        }
    }

    private function writeImage(GdImage $image, string $path, string $format, string $diskName): void
    {
        ob_start();
        $saved = match ($format) {
            'webp' => imagewebp($image, null, 86),
            'jpeg' => imagejpeg($image, null, 88),
            default => false,
        };
        $contents = ob_get_clean();

        if (! $saved || ! is_string($contents) || $contents === '') {
            throw new RuntimeException("Could not encode the {$format} image variant.");
        }

        if (! Storage::disk($diskName)->put($path, $contents, ['visibility' => 'public'])) {
            throw new RuntimeException("Could not save image variant [{$path}].");
        }
    }

    private function makeJpegCanvas(GdImage $source): GdImage
    {
        $width = imagesx($source);
        $height = imagesy($source);
        $canvas = imagecreatetruecolor($width, $height);

        if (! $canvas instanceof GdImage) {
            throw new RuntimeException('Could not allocate a JPEG image canvas.');
        }

        $white = imagecolorallocate($canvas, 255, 255, 255);

        if ($white === false) {
            imagedestroy($canvas);

            throw new RuntimeException('Could not allocate the JPEG background color.');
        }

        imagefill($canvas, 0, 0, $white);
        imagecopy($canvas, $source, 0, 0, 0, 0, $width, $height);

        return $canvas;
    }
}
