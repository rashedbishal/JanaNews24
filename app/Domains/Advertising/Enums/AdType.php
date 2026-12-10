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
        return match ($this) {
            self::ImageBanner => 'ছবির ব্যানার',
            self::HtmlCode => 'HTML কোড',
            self::NetworkUnit => 'নেটওয়ার্ক ইউনিট',
            self::Video => 'ভিডিও',
        };
    }
}
