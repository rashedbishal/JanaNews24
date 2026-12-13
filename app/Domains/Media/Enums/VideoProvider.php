<?php

namespace App\Domains\Media\Enums;

enum VideoProvider: string
{
    case YouTube = 'youtube';
    case Facebook = 'facebook';

    public function label(): string
    {
        return __("admin.enums.video_provider.{$this->value}");
    }
}
