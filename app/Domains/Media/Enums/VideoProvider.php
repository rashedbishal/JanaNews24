<?php

namespace App\Domains\Media\Enums;

enum VideoProvider: string
{
    case YouTube = 'youtube';
    case Facebook = 'facebook';

    public function label(): string
    {
        return match ($this) {
            self::YouTube => 'ইউটিউব',
            self::Facebook => 'ফেসবুক',
        };
    }
}
