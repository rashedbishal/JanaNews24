<?php

namespace App\Domains\Media\Actions;

use App\Domains\Media\Models\Media;
use Illuminate\Support\Facades\Storage;

class PurgeJpegVariants
{
    /**
     * @return array{candidates: int, removed: int, deleted_files: int, skipped: int}
     */
    public function handle(bool $apply): array
    {
        $candidates = 0;
        $removed = 0;
        $deletedFiles = 0;
        $skipped = 0;

        Media::query()->whereNotNull('variants')->cursor()->each(function (Media $media) use (
            $apply,
            &$candidates,
            &$removed,
            &$deletedFiles,
            &$skipped,
        ): void {
            $variants = is_array($media->variants) ? $media->variants : [];
            $nextVariants = $variants;

            foreach ($variants as $key => $path) {
                if (! str_ends_with($key, '_jpeg')) {
                    continue;
                }

                $candidates++;

                if (! $this->isSafeVariantPath($media, $path)) {
                    $skipped++;

                    continue;
                }

                if ($apply) {
                    $disk = Storage::disk($media->disk);

                    if ($disk->exists($path) && $disk->delete($path)) {
                        $deletedFiles++;
                    }

                    unset($nextVariants[$key]);
                    $removed++;
                }
            }

            if ($apply && $nextVariants !== $variants) {
                $media->forceFill(['variants' => $nextVariants])->save();
            }
        });

        return [
            'candidates' => $candidates,
            'removed' => $removed,
            'deleted_files' => $deletedFiles,
            'skipped' => $skipped,
        ];
    }

    private function isSafeVariantPath(Media $media, string $path): bool
    {
        if (
            $path === ''
            || str_starts_with($path, '/')
            || str_contains($path, '..')
        ) {
            return false;
        }

        $directory = dirname($media->storage_path);
        $baseName = pathinfo($media->storage_path, PATHINFO_FILENAME);
        $prefix = $directory === '.' ? '' : $directory.'/';
        $pattern = '/^'.preg_quote($prefix.$baseName, '/').'-\d+\.jpg$/';

        return preg_match($pattern, $path) === 1;
    }
}
