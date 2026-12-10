<?php

namespace App\Domains\Editorial\Enums;

enum ChangeType: string
{
    case Initial = 'initial';
    case Minor = 'minor';
    case Material = 'material';

    public function label(): string
    {
        return match ($this) {
            self::Initial => 'প্রাথমিক',
            self::Minor => 'সামান্য',
            self::Material => 'গুরুত্বপূর্ণ',
        };
    }
}
