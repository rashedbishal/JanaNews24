<?php

namespace App\Domains\NoticeStrip\Enums;

enum NoticeSpeed: string
{
    case Slow = 'slow';
    case Normal = 'normal';
    case Fast = 'fast';

    public function pixelsPerSecond(): int
    {
        return match ($this) {
            self::Slow => 24,
            self::Normal => 40,
            self::Fast => 64,
        };
    }
}
