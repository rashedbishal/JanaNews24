<?php

namespace App\Domains\Homepage\Enums;

enum HomepageSourceType: string
{
    case Manual = 'manual';
    case Latest = 'latest';
    case Category = 'category';

    public function label(): string
    {
        return __("admin.enums.homepage_source_type.{$this->value}");
    }
}
