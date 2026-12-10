<?php

namespace App\Domains\Homepage\Enums;

enum HomepageSourceType: string
{
    case Manual = 'manual';
    case Latest = 'latest';
    case Category = 'category';

    public function label(): string
    {
        return match ($this) {
            self::Manual => 'সম্পাদকের নির্বাচন',
            self::Latest => 'সর্বশেষ',
            self::Category => 'বিভাগ',
        };
    }
}
