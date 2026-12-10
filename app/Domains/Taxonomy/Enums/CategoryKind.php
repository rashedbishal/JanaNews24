<?php

namespace App\Domains\Taxonomy\Enums;

enum CategoryKind: string
{
    case Editorial = 'editorial';
    case SystemView = 'system_view';

    public function label(): string
    {
        return match ($this) {
            self::Editorial => 'সম্পাদকীয় বিভাগ',
            self::SystemView => 'সিস্টেম ভিউ',
        };
    }
}
