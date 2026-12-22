<?php

namespace App\Domains\Media\Services;

use App\Domains\Media\Models\Media;

class MediaUploadResource
{
    /**
     * @return array{
     *     id: int,
     *     url: string,
     *     variants: array<int|string, string>,
     *     alt: string|null,
     *     caption: string|null,
     *     credit: string|null,
     *     width: int|null,
     *     height: int|null,
     *     media_type: string,
     *     original_name: string,
     *     file_size: int
     * }
     */
    public function picker(Media $media): array
    {
        return [
            'id' => (int) $media->getKey(),
            'url' => $media->url,
            'variants' => $media->variantUrls(),
            'alt' => $media->alt_text,
            'caption' => $media->caption,
            'credit' => $media->credit,
            'width' => $media->width,
            'height' => $media->height,
            'media_type' => $media->media_type->value,
            'original_name' => $media->original_name,
            'file_size' => $media->file_size,
        ];
    }
}
