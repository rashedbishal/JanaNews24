<?php

namespace App\Domains\Media\Services;

use App\Domains\Media\Exceptions\ImageDimensionsExceeded;
use App\Domains\Media\Exceptions\InvalidImageContent;
use GdImage;
use RuntimeException;

class ImageSanitizer
{
    private const MAX_IMAGE_PIXELS = 12_000_000;

    /**
     * @return array{width: int, height: int}
     */
    public function imageDimensions(string $sourcePath, string $expectedMimeType): array
    {
        $imageSize = @getimagesize($sourcePath);

        if ($imageSize === false || $imageSize['mime'] !== $expectedMimeType) {
            throw new InvalidImageContent('The uploaded image could not be decoded.');
        }

        $width = $imageSize[0];
        $height = $imageSize[1];

        if ($width < 1 || $height < 1) {
            throw new InvalidImageContent('The uploaded image dimensions are invalid.');
        }

        if ($width > intdiv(self::MAX_IMAGE_PIXELS, $height)) {
            throw new ImageDimensionsExceeded('The uploaded image exceeds the pixel limit.');
        }

        return ['width' => $width, 'height' => $height];
    }

    public function convertToWebp(string $sourcePath, string $extension): string
    {
        if ($extension === 'gif') {
            return $this->convertGifToWebp($sourcePath);
        }

        $contents = file_get_contents($sourcePath);

        if (! is_string($contents)) {
            throw new RuntimeException('Could not read the uploaded image.');
        }

        $image = @imagecreatefromstring($contents);

        if (! $image instanceof GdImage) {
            throw new InvalidImageContent('The uploaded image could not be decoded.');
        }

        if (! function_exists('imagewebp')) {
            imagedestroy($image);

            throw new RuntimeException('GD WebP encoding is unavailable.');
        }

        $temporaryPath = tempnam(sys_get_temp_dir(), 'jananews-image-');

        if (! is_string($temporaryPath)) {
            imagedestroy($image);

            throw new RuntimeException('Could not create a temporary image file.');
        }

        try {
            if ($extension !== 'jpg') {
                imagealphablending($image, false);
                imagesavealpha($image, true);
            }

            $saved = imagewebp($image, $temporaryPath, 90);
        } finally {
            imagedestroy($image);
        }

        if (! $saved) {
            if (! unlink($temporaryPath)) {
                throw new RuntimeException('Could not remove a failed temporary WebP image.');
            }

            throw new RuntimeException('Could not encode the uploaded image as WebP.');
        }

        return $temporaryPath;
    }

    private function convertGifToWebp(string $sourcePath): string
    {
        $imagickClass = 'Imagick';

        if (! class_exists($imagickClass)) {
            throw new RuntimeException('The Imagick PHP extension is required to preserve GIF animation during WebP conversion.');
        }

        if ($imagickClass::queryFormats('WEBP') === []) {
            throw new RuntimeException('ImageMagick WebP encoding is unavailable.');
        }

        $temporaryPath = tempnam(sys_get_temp_dir(), 'jananews-image-');

        if (! is_string($temporaryPath)) {
            throw new RuntimeException('Could not create a temporary image file.');
        }

        $image = new $imagickClass;
        $converted = false;

        try {
            try {
                $image->readImage($sourcePath);

                foreach ($image as $frame) {
                    $frame->stripImage();
                }

                $image->setFormat('WEBP');
                $contents = $image->getImagesBlob();

                if ($contents === '' || file_put_contents($temporaryPath, $contents) !== strlen($contents)) {
                    throw new RuntimeException('Could not encode the uploaded GIF as WebP.');
                }
                $converted = true;
            } catch (\Throwable $exception) {
                if (! is_a($exception, 'ImagickException')) {
                    throw $exception;
                }

                throw new InvalidImageContent('The uploaded GIF could not be decoded.', previous: $exception);
            }
        } finally {
            $image->clear();
            $image->destroy();

            if (! $converted && is_file($temporaryPath) && ! unlink($temporaryPath)) {
                throw new RuntimeException('Could not remove a failed temporary WebP image.');
            }
        }

        return $temporaryPath;
    }
}
