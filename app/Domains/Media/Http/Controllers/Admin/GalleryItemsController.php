<?php

namespace App\Domains\Media\Http\Controllers\Admin;

use App\Domains\Media\Actions\ManageGalleryItems;
use App\Domains\Media\Http\Requests\Admin\GalleryItemCaptionRequest;
use App\Domains\Media\Http\Requests\Admin\GalleryItemsRequest;
use App\Domains\Media\Http\Requests\Admin\GalleryReorderRequest;
use App\Domains\Media\Models\Gallery;
use App\Domains\Media\Models\GalleryItem;
use Illuminate\Http\RedirectResponse;

class GalleryItemsController
{
    public function store(
        GalleryItemsRequest $request,
        Gallery $gallery,
        ManageGalleryItems $manageGalleryItems,
    ): RedirectResponse {
        $manageGalleryItems->add($gallery, $request->validated('media_ids'));

        return back()->with('success', 'ছবিগুলো গ্যালারিতে যোগ হয়েছে।');
    }

    public function update(
        GalleryItemCaptionRequest $request,
        Gallery $gallery,
        GalleryItem $item,
        ManageGalleryItems $manageGalleryItems,
    ): RedirectResponse {
        $manageGalleryItems->updateCaption(
            $gallery,
            $item,
            $request->validated('caption'),
        );

        return back()->with('success', 'ছবির ক্যাপশন হালনাগাদ হয়েছে।');
    }

    public function reorder(
        GalleryReorderRequest $request,
        Gallery $gallery,
        ManageGalleryItems $manageGalleryItems,
    ): RedirectResponse {
        $manageGalleryItems->reorder($gallery, $request->validated('order'));

        return back()->with('success', 'গ্যালারির ছবির ক্রম হালনাগাদ হয়েছে।');
    }

    public function destroy(
        Gallery $gallery,
        GalleryItem $item,
        ManageGalleryItems $manageGalleryItems,
    ): RedirectResponse {
        $manageGalleryItems->remove($gallery, $item);

        return back()->with('success', 'ছবিটি গ্যালারি থেকে সরানো হয়েছে।');
    }
}
