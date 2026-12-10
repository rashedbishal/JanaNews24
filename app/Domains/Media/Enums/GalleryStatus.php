<?php

namespace App\Domains\Media\Enums;

enum GalleryStatus: string
{
    case Draft = 'draft';
    case Published = 'published';
    case Archived = 'archived';

    public function label(): string
    {
        return match ($this) {
            self::Draft => 'খসড়া',
            self::Published => 'প্রকাশিত',
            self::Archived => 'আর্কাইভ করা',
        };
    }
}
