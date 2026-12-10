<?php

namespace App\Domains\Media\Services;

use GdImage;
use RuntimeException;

class ImageSanitizer
{
    public function stripMetadata(string $sourcePath, string $extension): string
    {
        if ($extension === 'gif') {
            // GIF has no EXIF container; preserving the source retains its animation.
            return $sourcePath;
        }

        $contents = file_get_contents($sourcePath);

        if (! is_string($contents)) {
            throw new RuntimeException('Could not read the uploaded image.');
        }

        $image = imagecreatefromstring($contents);

        if (! $image instanceof GdImage) {
            throw new RuntimeException('The uploaded image could not be decoded.');
        }

        $temporaryPath = tempnam(sys_get_temp_dir(), 'jananews-image-');

        if (! is_string($temporaryPath)) {
            imagedestroy($image);

            throw new RuntimeException('Could not create a temporary image file.');
        }

        try {
            if ($extension === 'png' || $extension === 'webp') {
                imagealphablending($image, false);
                imagesavealpha($image, true);
            }

            $saved = match ($extension) {
                'jpg' => imagejpeg($image, $temporaryPath, 92),
                'png' => imagepng($image, $temporaryPath, 6),
                'webp' => function_exists('imagewebp')
                    ? imagewebp($image, $temporaryPath, 90)
                    : false,
                default => false,
            };
        } finally {
            imagedestroy($image);
        }

        if (! $saved) {
            unlink($temporaryPath);

            throw new RuntimeException('Could not strip metadata from the uploaded image.');
        }

        return $temporaryPath;
    }
}
