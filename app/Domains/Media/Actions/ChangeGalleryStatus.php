<?php

namespace App\Domains\Media\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Media\Enums\GalleryStatus;
use App\Domains\Media\Models\Gallery;
use App\Domains\Media\Models\GalleryItem;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ChangeGalleryStatus
{
    public function publish(Gallery $gallery): Gallery
    {
        return DB::transaction(function () use ($gallery): Gallery {
            $gallery = Gallery::query()->whereKey($gallery->getKey())->lockForUpdate()->firstOrFail();
            $hasUsableImages = GalleryItem::query()
                ->where('gallery_id', $gallery->getKey())
                ->whereHas('media', static fn ($media) => $media->whereNull('deleted_at'))
                ->exists();

            if (! $hasUsableImages) {
                throw ValidationException::withMessages([
                    'gallery' => 'প্রকাশের আগে গ্যালারিতে অন্তত একটি সক্রিয় ছবি যোগ করুন।',
                ]);
            }

            $oldStatus = $gallery->status->value;
            $gallery->status = GalleryStatus::Published;
            $gallery->published_at ??= now();
            $gallery->save();

            app(AuditLogger::class)->log(
                'gallery.published',
                $gallery,
                ['status' => $oldStatus],
                ['status' => $gallery->status->value],
            );

            return $gallery->refresh();
        });
    }

    public function archive(Gallery $gallery): Gallery
    {
        return DB::transaction(function () use ($gallery): Gallery {
            $gallery = Gallery::query()->whereKey($gallery->getKey())->lockForUpdate()->firstOrFail();
            $oldStatus = $gallery->status->value;
            $gallery->status = GalleryStatus::Archived;
            $gallery->save();

            app(AuditLogger::class)->log(
                'gallery.archived',
                $gallery,
                ['status' => $oldStatus],
                ['status' => $gallery->status->value],
            );

            return $gallery->refresh();
        });
    }
}
