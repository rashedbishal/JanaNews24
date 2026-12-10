<?php

namespace App\Domains\Media\Enums;

enum MediaType: string
{
    case Image = 'image';
    case Video = 'video';
    case Document = 'document';

    public function label(): string
    {
        return match ($this) {
            self::Image => 'ছবি',
            self::Video => 'ভিডিও',
            self::Document => 'নথি',
        };
    }
}
