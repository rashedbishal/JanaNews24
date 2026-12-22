<?php

namespace App\Domains\Media\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Media\Enums\MediaType;
use App\Domains\Media\Models\Gallery;
use App\Domains\Media\Models\GalleryItem;
use App\Domains\Media\Models\Media;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ManageGalleryItems
{
    /**
     * @param  list<int|string>  $mediaIds
     */
    public function add(Gallery $gallery, array $mediaIds): void
    {
        $mediaIds = array_values(array_unique(array_map('intval', $mediaIds)));

        DB::transaction(function () use ($gallery, $mediaIds): void {
            $gallery = Gallery::query()->whereKey($gallery->getKey())->lockForUpdate()->firstOrFail();
            $validMediaIds = Media::query()
                ->whereIn('id', $mediaIds)
                ->where('media_type', MediaType::Image->value)
                ->whereNull('deleted_at')
                ->lockForUpdate()
                ->pluck('id')
                ->map(static fn (int|string $id): int => (int) $id)
                ->all();

            if (count($validMediaIds) !== count($mediaIds)) {
                throw ValidationException::withMessages([
                    'media_ids' => __('admin.errors.gallery_active_images_only'),
                ]);
            }

            $existingIds = GalleryItem::query()
                ->where('gallery_id', $gallery->getKey())
                ->whereIn('media_id', $mediaIds)
                ->pluck('media_id')
                ->map(static fn (int|string $id): int => (int) $id)
                ->all();
            $newIds = array_values(array_diff($mediaIds, $existingIds));
            $nextOrder = (int) GalleryItem::query()
                ->where('gallery_id', $gallery->getKey())
                ->max('display_order');

            if ($nextOrder + count($newIds) > 65_535) {
                throw ValidationException::withMessages([
                    'media_ids' => __('admin.errors.gallery_image_limit'),
                ]);
            }

            foreach ($newIds as $mediaId) {
                GalleryItem::query()->create([
                    'gallery_id' => $gallery->getKey(),
                    'media_id' => $mediaId,
                    'display_order' => ++$nextOrder,
                ]);
            }

            if ($newIds !== []) {
                app(AuditLogger::class)->log('gallery.items_added', $gallery, null, [
                    'media_ids' => $newIds,
                ]);
            }
        });
    }

    public function updateCaption(Gallery $gallery, GalleryItem $item, ?string $caption): void
    {
        DB::transaction(function () use ($gallery, $item, $caption): void {
            $gallery = Gallery::query()->whereKey($gallery->getKey())->lockForUpdate()->firstOrFail();
            $item = GalleryItem::query()
                ->where('gallery_id', $gallery->getKey())
                ->whereKey($item->getKey())
                ->lockForUpdate()
                ->firstOrFail();
            $oldCaption = $item->caption;
            $item->caption = $caption;
            $item->save();

            app(AuditLogger::class)->log(
                'gallery.item_caption_updated',
                $item,
                ['caption' => $oldCaption],
                ['caption' => $item->caption],
            );
        });
    }

    /**
     * @param  list<int|string>  $orderedIds
     */
    public function reorder(Gallery $gallery, array $orderedIds): void
    {
        $orderedIds = array_map('intval', $orderedIds);

        DB::transaction(function () use ($gallery, $orderedIds): void {
            $gallery = Gallery::query()->whereKey($gallery->getKey())->lockForUpdate()->firstOrFail();
            $allItems = GalleryItem::query()
                ->where('gallery_id', $gallery->getKey())
                ->orderBy('display_order')
                ->orderBy('id')
                ->lockForUpdate()
                ->get();
            $currentIds = $allItems
                ->map(static fn (GalleryItem $item): int => (int) $item->getKey())
                ->all();
            $expected = $currentIds;
            $requested = $orderedIds;
            sort($expected);
            sort($requested);

            if ($expected !== $requested) {
                throw ValidationException::withMessages([
                    'order' => __('admin.errors.all_gallery_images_required'),
                ]);
            }

            if ($currentIds === $orderedIds) {
                return;
            }

            $items = $allItems->keyBy(static fn (GalleryItem $item): int => (int) $item->getKey());

            foreach ($orderedIds as $index => $itemId) {
                $item = $items->get($itemId);

                if (! $item instanceof GalleryItem) {
                    throw ValidationException::withMessages([
                        'order' => __('admin.errors.gallery_image_unavailable'),
                    ]);
                }

                $item->display_order = $index + 1;
                $item->save();
            }

            app(AuditLogger::class)->log(
                'gallery.items_reordered',
                $gallery,
                ['order' => $currentIds],
                ['order' => $orderedIds],
            );
        });
    }

    public function remove(Gallery $gallery, GalleryItem $item): void
    {
        DB::transaction(function () use ($gallery, $item): void {
            $gallery = Gallery::query()->whereKey($gallery->getKey())->lockForUpdate()->firstOrFail();
            $item = GalleryItem::query()
                ->where('gallery_id', $gallery->getKey())
                ->whereKey($item->getKey())
                ->lockForUpdate()
                ->firstOrFail();
            $snapshot = [
                'media_id' => (int) $item->media_id,
                'display_order' => $item->display_order,
                'caption' => $item->caption,
            ];
            $item->delete();

            app(AuditLogger::class)->log('gallery.item_removed', $gallery, $snapshot, null);
        });
    }
}
