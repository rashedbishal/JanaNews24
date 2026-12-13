<?php

namespace App\Domains\Taxonomy\Enums;

enum CategoryKind: string
{
    case Editorial = 'editorial';
    case SystemView = 'system_view';

    public function label(): string
    {
        return __("admin.enums.category_kind.{$this->value}");
    }
}
