<?php

namespace App\Domains\Media\Http\Controllers\Admin;

use App\Domains\Media\Actions\ChangeGalleryStatus;
use App\Domains\Media\Models\Gallery;
use Illuminate\Http\RedirectResponse;

class GalleryStatusController
{
    public function publish(Gallery $gallery, ChangeGalleryStatus $changeGalleryStatus): RedirectResponse
    {
        $changeGalleryStatus->publish($gallery);

        return back()->with('success', __('media.gallery_published'));
    }

    public function archive(Gallery $gallery, ChangeGalleryStatus $changeGalleryStatus): RedirectResponse
    {
        $changeGalleryStatus->archive($gallery);

        return back()->with('success', __('media.gallery_archived'));
    }
}
