<?php

namespace App\Domains\Editorial\Enums;

enum ChangeType: string
{
    case Initial = 'initial';
    case Minor = 'minor';
    case Material = 'material';

    public function label(): string
    {
        return __("admin.enums.change_type.{$this->value}");
    }
}
