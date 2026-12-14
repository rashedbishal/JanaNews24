<?php

namespace App\Domains\Media\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Identity\Models\User;
use App\Domains\Media\Enums\GalleryStatus;
use App\Domains\Media\Enums\MediaType;
use App\Domains\Media\Models\Gallery;
use App\Domains\Media\Models\Media;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class SaveGallery
{
    /**
     * @param  array<string, mixed>  $values
     */
    public function handle(?Gallery $gallery, array $values, User $actor): Gallery
    {
        $values = $this->validatedValues($values);

        return DB::transaction(function () use ($gallery, $values, $actor): Gallery {
            $gallery = $gallery === null
                ? new Gallery([
                    'created_by' => $actor->getKey(),
                    'status' => GalleryStatus::Draft,
                ])
                : Gallery::query()->whereKey($gallery->getKey())->lockForUpdate()->firstOrFail();
            if ($values['cover_media_id'] !== null) {
                $hasUsableCover = Media::query()
                    ->whereKey($values['cover_media_id'])
                    ->where('media_type', MediaType::Image->value)
                    ->lockForUpdate()
                    ->exists();

                if (! $hasUsableCover) {
                    throw ValidationException::withMessages([
                        'cover_media_id' => 'শুধু সক্রিয় ছবি কভার হিসেবে নির্বাচন করা যাবে।',
                    ]);
                }
            }
            $oldValues = $gallery->exists ? $this->snapshot($gallery) : null;
            $gallery->fill([
                'title' => $values['title'],
                'slug' => $values['slug'],
                'description' => $values['description'] ?? null,
                'cover_media_id' => $values['cover_media_id'] ?? null,
            ]);
            $gallery->save();

            app(AuditLogger::class)->log(
                $oldValues === null ? 'gallery.created' : 'gallery.updated',
                $gallery,
                $oldValues,
                $this->snapshot($gallery),
            );

            return $gallery->refresh();
        });
    }

    public function delete(Gallery $gallery): void
    {
        DB::transaction(function () use ($gallery): void {
            $gallery = Gallery::query()->whereKey($gallery->getKey())->lockForUpdate()->firstOrFail();
            $oldValues = $this->snapshot($gallery);
            $gallery->delete();

            app(AuditLogger::class)->log('gallery.deleted', $gallery, $oldValues, null);
        });
    }

    /**
     * @return array<string, mixed>
     */
    private function snapshot(Gallery $gallery): array
    {
        return [
            'title' => $gallery->title,
            'slug' => $gallery->slug,
            'description' => $gallery->description,
            'cover_media_id' => $gallery->cover_media_id === null ? null : (int) $gallery->cover_media_id,
            'status' => $gallery->status->value,
        ];
    }

    /**
     * @param  array<string, mixed>  $values
     * @return array{title: string, slug: string, description: string|null, cover_media_id: int|string|null}
     */
    private function validatedValues(array $values): array
    {
        $title = $values['title'] ?? null;
        $slug = $values['slug'] ?? null;
        $description = $values['description'] ?? null;
        $coverMediaId = $values['cover_media_id'] ?? null;

        if (
            ! is_string($title)
            || ! is_string($slug)
            || ($description !== null && ! is_string($description))
            || ($coverMediaId !== null && ! is_int($coverMediaId) && ! is_string($coverMediaId))
        ) {
            throw ValidationException::withMessages([
                'gallery' => 'গ্যালারির তথ্য সঠিকভাবে পূরণ করুন।',
            ]);
        }

        return [
            'title' => $title,
            'slug' => $slug,
            'description' => $description,
            'cover_media_id' => $coverMediaId,
        ];
    }
}
