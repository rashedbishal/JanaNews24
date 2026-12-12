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

        return back()->with('success', 'গ্যালারি প্রকাশিত হয়েছে।');
    }

    public function archive(Gallery $gallery, ChangeGalleryStatus $changeGalleryStatus): RedirectResponse
    {
        $changeGalleryStatus->archive($gallery);

        return back()->with('success', 'গ্যালারি আর্কাইভ করা হয়েছে।');
    }
}
