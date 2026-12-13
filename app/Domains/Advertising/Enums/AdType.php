<?php

namespace App\Domains\Advertising\Enums;

enum AdType: string
{
    case ImageBanner = 'image_banner';
    case HtmlCode = 'html_code';
    case NetworkUnit = 'network_unit';
    case Video = 'video';

    public function label(): string
    {
        return __("admin.enums.ad_type.{$this->value}");
    }
}
