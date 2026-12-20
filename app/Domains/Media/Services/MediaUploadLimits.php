<?php

namespace App\Domains\Media\Services;

use App\Domains\Media\Enums\MediaType;
use App\Domains\Media\Support\IniSize;
use Illuminate\Support\Facades\DB;
use LogicException;

class MediaUploadLimits
{
    /**
     * @return array{image: int, video: int}
     */
    public function megabytesByType(): array
    {
        $settings = DB::table('site_settings')
            ->whereIn('setting_key', ['uploads.max_image_mb', 'uploads.max_video_mb'])
            ->pluck('setting_value', 'setting_key');

        return [
            'image' => $this->decodeMegabytes(
                $settings->get('uploads.max_image_mb'),
                'uploads.max_image_mb',
                (int) config('media.absolute_max_image_mb'),
                (int) config('media.default_image_mb'),
            ),
            'video' => $this->decodeMegabytes(
                $settings->get('uploads.max_video_mb'),
                'uploads.max_video_mb',
                (int) config('media.absolute_max_video_mb'),
                (int) config('media.default_video_mb'),
            ),
        ];
    }

    /**
     * @return array{
     *     imageMb: int,
     *     videoMb: int,
     *     imageMimes: list<string>,
     *     videoMimes: list<string>,
     *     chunkBytes: int,
     *     chunkingEnabled: true,
     *     minChunkBytes: int,
     *     maxChunkBytes: int,
     *     maxImagePixels: int,
     *     absoluteMaxImageMb: int,
     *     absoluteMaxVideoMb: int,
     *     maxChunks: int,
     *     singleRequestMaxBytes: int
     * }
     */
    public function sharedProps(): array
    {
        $limits = $this->megabytesByType();

        return [
            'imageMb' => $limits['image'],
            'videoMb' => $limits['video'],
            'imageMimes' => ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
            'videoMimes' => ['video/mp4', 'video/webm'],
            'chunkBytes' => (int) config('media.chunk_bytes'),
            'chunkingEnabled' => true,
            'minChunkBytes' => (int) config('media.min_chunk_bytes'),
            'maxChunkBytes' => (int) config('media.max_chunk_bytes'),
            'maxImagePixels' => (int) config('media.max_image_pixels'),
            'absoluteMaxImageMb' => (int) config('media.absolute_max_image_mb'),
            'absoluteMaxVideoMb' => (int) config('media.absolute_max_video_mb'),
            'maxChunks' => (int) config('media.max_chunks'),
            'singleRequestMaxBytes' => $this->singleRequestMaxBytes(),
        ];
    }

    public function singleRequestMaxBytes(): int
    {
        $uploadLimit = IniSize::toBytes(ini_get('upload_max_filesize'));
        $postLimit = IniSize::toBytes(ini_get('post_max_size'));
        $postFileLimit = $postLimit === null
            ? PHP_INT_MAX
            : max(0, $postLimit - 16_384);

        return min($uploadLimit ?? PHP_INT_MAX, $postFileLimit);
    }

    public function maximumBytes(MediaType $type): int
    {
        $limits = $this->megabytesByType();

        return match ($type) {
            MediaType::Image => $limits['image'] * 1024 * 1024,
            MediaType::Video => $limits['video'] * 1024 * 1024,
            MediaType::Document => throw new LogicException('Documents are not accepted by the media upload endpoint.'),
        };
    }

    public function megabytes(MediaType $type): int
    {
        $limits = $this->megabytesByType();

        return match ($type) {
            MediaType::Image => $limits['image'],
            MediaType::Video => $limits['video'],
            MediaType::Document => throw new LogicException('Documents are not accepted by the media upload endpoint.'),
        };
    }

    private function decodeMegabytes(mixed $raw, string $key, int $ceiling, int $default): int
    {
        $value = $raw === null
            ? $default
            : (is_string($raw) ? json_decode($raw, true, 512, JSON_THROW_ON_ERROR) : null);

        if (! is_int($value) || $value < 1 || $value > $ceiling) {
            throw new LogicException("Upload setting [{$key}] is outside its configured limits.");
        }

        return $value;
    }
}
