<?php

namespace App\Domains\Media\Enums;

enum MediaType: string
{
    case Image = 'image';
    case Video = 'video';
    case Document = 'document';

    public function label(): string
    {
        return __("admin.enums.media_type.{$this->value}");
    }
}
