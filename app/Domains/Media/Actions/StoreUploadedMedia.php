<?php

namespace App\Domains\Media\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Identity\Models\User;
use App\Domains\Media\Enums\MediaType;
use App\Domains\Media\Exceptions\ImageDimensionsExceeded;
use App\Domains\Media\Exceptions\InvalidImageContent;
use App\Domains\Media\Jobs\GenerateImageVariants;
use App\Domains\Media\Models\Media;
use App\Domains\Media\Services\ImageSanitizer;
use App\Domains\Settings\Models\SiteSetting;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use LogicException;
use RuntimeException;
use Throwable;

class StoreUploadedMedia
{
    /**
     * @var array<string, array{extensions: list<string>, media_type: string}>
     */
    private const MIME_TYPES = [
        'image/jpeg' => ['extensions' => ['jpg', 'jpeg'], 'media_type' => 'image'],
        'image/png' => ['extensions' => ['png'], 'media_type' => 'image'],
        'image/webp' => ['extensions' => ['webp'], 'media_type' => 'image'],
        'image/gif' => ['extensions' => ['gif'], 'media_type' => 'image'],
        'video/mp4' => ['extensions' => ['mp4'], 'media_type' => 'video'],
        'video/webm' => ['extensions' => ['webm'], 'media_type' => 'video'],
    ];

    public function __construct(private readonly ImageSanitizer $imageSanitizer) {}

    public function handle(
        UploadedFile $file,
        User $uploader,
        MediaType $expectedType,
        string $errorKey = 'file',
    ): Media {
        if (! $file->isValid()) {
            throw ValidationException::withMessages([
                $errorKey => 'ফাইলটি আপলোড করা যায়নি। ফাইলটি খালি অথবা সার্ভারের সর্বোচ্চ আপলোড সীমার চেয়ে বড় হতে পারে।',
            ]);
        }

        $fileSize = $file->getSize();

        if (! is_int($fileSize) || $fileSize <= 0) {
            throw ValidationException::withMessages([
                $errorKey => 'খালি ফাইল আপলোড করা যাবে না।',
            ]);
        }

        $clientExtension = strtolower(pathinfo($file->getClientOriginalName(), PATHINFO_EXTENSION));
        $detectedMimeType = (new \finfo(FILEINFO_MIME_TYPE))->file($file->getPathname());
        $definition = is_string($detectedMimeType)
            ? (self::MIME_TYPES[$detectedMimeType] ?? null)
            : null;

        if (
            $definition === null
            || ! in_array($clientExtension, $definition['extensions'], true)
        ) {
            throw ValidationException::withMessages([
                $errorKey => 'ফাইলের এক্সটেনশন ও প্রকৃত MIME ধরন অনুমোদিত নয়।',
            ]);
        }

        $mediaType = MediaType::from($definition['media_type']);

        if ($mediaType !== $expectedType) {
            throw ValidationException::withMessages([
                $errorKey => 'নির্বাচিত আপলোডের ধরন ও ফাইলের প্রকৃত ধরন মিলছে না।',
            ]);
        }

        if ($fileSize > $this->maximumBytes($mediaType)) {
            throw ValidationException::withMessages([
                $errorKey => 'ফাইলটি নির্ধারিত সর্বোচ্চ আকারের চেয়ে বড়।',
            ]);
        }

        $sourcePath = $file->getPathname();
        $processedPath = $sourcePath;
        $storedExtension = $mediaType === MediaType::Image ? 'webp' : $clientExtension;
        $storedMimeType = $mediaType === MediaType::Image ? 'image/webp' : $detectedMimeType;
        $checksum = hash_file('sha256', $sourcePath);

        if (! is_string($checksum)) {
            throw new RuntimeException('Could not calculate the uploaded file checksum.');
        }

        try {
            if ($mediaType === MediaType::Image) {
                try {
                    $this->imageSanitizer->imageDimensions($sourcePath, $detectedMimeType);
                } catch (ImageDimensionsExceeded $exception) {
                    throw ValidationException::withMessages([
                        $errorKey => 'ছবিটির রেজোলিউশন নির্ধারিত সীমার চেয়ে বড়।',
                    ]);
                } catch (InvalidImageContent $exception) {
                    throw ValidationException::withMessages([
                        $errorKey => 'ছবির ফাইলটি বৈধ নয় বা পড়া যাচ্ছে না।',
                    ]);
                }

                try {
                    $processedPath = $this->imageSanitizer->convertToWebp(
                        $sourcePath,
                        $clientExtension,
                    );
                } catch (InvalidImageContent $exception) {
                    throw ValidationException::withMessages([
                        $errorKey => 'ছবির ফাইলটি বৈধ নয় বা পড়া যাচ্ছে না।',
                    ]);
                }
            }

            $storedSize = filesize($processedPath);

            if (! is_int($storedSize) || $storedSize <= 0) {
                throw new RuntimeException('Could not calculate the stored file size.');
            }

            $dimensions = null;

            if ($mediaType === MediaType::Image) {
                $imageSize = getimagesize($processedPath);

                if ($imageSize === false || $imageSize['mime'] !== 'image/webp') {
                    throw new RuntimeException('The converted WebP image could not be read.');
                }

                $dimensions = [
                    'width' => $imageSize[0],
                    'height' => $imageSize[1],
                ];
            }

            $originalName = $this->safeOriginalName(
                $file->getClientOriginalName(),
                $clientExtension,
            );
            $fileName = Str::uuid().'.'.$storedExtension;
            $storagePath = now('UTC')->format('Y/m').'/'.$fileName;
            $storedPath = null;

            try {
                $media = DB::transaction(function () use (
                    $checksum,
                    $dimensions,
                    $fileName,
                    $mediaType,
                    $originalName,
                    $storagePath,
                    $storedMimeType,
                    $storedSize,
                    $processedPath,
                    $uploader,
                    &$storedPath,
                ): Media {
                    $existing = Media::query()
                        ->where('checksum', $checksum)
                        ->lockForUpdate()
                        ->first();

                    if ($existing instanceof Media) {
                        return $existing;
                    }

                    $storedPath = $storagePath;
                    $this->writeFile($processedPath, $storagePath);

                    $media = Media::query()->create([
                        'uploaded_by' => $uploader->getKey(),
                        'uploaded_by_reader_id' => null,
                        'original_name' => $originalName,
                        'file_name' => $fileName,
                        'disk' => 'media',
                        'storage_path' => $storagePath,
                        'mime_type' => $storedMimeType,
                        'file_extension' => pathinfo($fileName, PATHINFO_EXTENSION),
                        'file_size' => $storedSize,
                        'width' => $dimensions['width'] ?? null,
                        'height' => $dimensions['height'] ?? null,
                        'duration_seconds' => null,
                        'variants' => null,
                        'media_type' => $mediaType->value,
                        'checksum' => $checksum,
                    ]);

                    app(AuditLogger::class)->log(
                        'media.uploaded',
                        $media,
                        null,
                        [
                            'file_name' => $fileName,
                            'media_type' => $mediaType->value,
                            'checksum' => $checksum,
                        ],
                    );

                    return $media;
                });
            } catch (Throwable $exception) {
                if ($storedPath !== null && ! Storage::disk('media')->delete($storedPath)) {
                    Log::error('Failed to remove a media file after its database transaction failed.', [
                        'storage_path' => $storedPath,
                        'exception' => $exception,
                    ]);
                }

                throw $exception;
            }

            if (
                $mediaType === MediaType::Image
                && $media->getRawOriginal('variants') === null
                && $media->getRawOriginal('storage_path') === $storagePath
            ) {
                GenerateImageVariants::dispatch((int) $media->getKey())->afterCommit();
            }

            return $media;
        } finally {
            if ($processedPath !== $sourcePath && is_file($processedPath) && ! unlink($processedPath)) {
                Log::warning('Failed to remove a temporary sanitized image.', [
                    'temporary_path' => $processedPath,
                ]);
            }
        }
    }

    private function maximumBytes(MediaType $type): int
    {
        if ($type === MediaType::Document) {
            throw new LogicException('Documents are not accepted by the media upload endpoint.');
        }

        $settingKey = match ($type) {
            MediaType::Image => 'uploads.max_image_mb',
            MediaType::Video => 'uploads.max_video_mb',
        };
        $setting = SiteSetting::query()->where('setting_key', $settingKey)->first();

        if ($setting === null) {
            throw new LogicException("Required upload setting [{$settingKey}] is missing.");
        }

        $maximumMegabytes = json_decode(
            (string) $setting->getRawOriginal('setting_value'),
            true,
            512,
            JSON_THROW_ON_ERROR,
        );

        if (! is_int($maximumMegabytes) || $maximumMegabytes < 1) {
            throw new LogicException("Upload setting [{$settingKey}] must be a positive integer.");
        }

        return $maximumMegabytes * 1024 * 1024;
    }

    private function safeOriginalName(string $clientName, string $extension): string
    {
        $baseName = basename(str_replace('\\', '/', $clientName));
        $safeName = preg_replace('/[\x00-\x1F\x7F]/u', '', $baseName);
        $safeName = is_string($safeName) ? trim($safeName) : '';

        return $safeName === ''
            ? "upload.{$extension}"
            : mb_substr($safeName, 0, 255);
    }

    private function writeFile(string $sourcePath, string $storagePath): void
    {
        $stream = fopen($sourcePath, 'rb');

        if (! is_resource($stream)) {
            throw new RuntimeException('Could not open the validated media file for storage.');
        }

        try {
            $stored = Storage::disk('media')->writeStream(
                $storagePath,
                $stream,
                ['visibility' => 'public'],
            );
        } finally {
            fclose($stream);
        }

        if (! $stored) {
            throw new RuntimeException('The media file could not be written to the media disk.');
        }
    }
}
