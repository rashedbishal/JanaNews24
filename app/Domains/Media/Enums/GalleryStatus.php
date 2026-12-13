<?php

namespace App\Domains\Media\Enums;

enum GalleryStatus: string
{
    case Draft = 'draft';
    case Published = 'published';
    case Archived = 'archived';

    public function label(): string
    {
        return __("admin.enums.gallery_status.{$this->value}");
    }
}
