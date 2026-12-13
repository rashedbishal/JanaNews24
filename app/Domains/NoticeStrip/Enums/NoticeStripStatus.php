<?php

namespace App\Domains\NoticeStrip\Enums;

enum NoticeStripStatus: string
{
    case Active = 'active';
    case Scheduled = 'scheduled';
    case Expired = 'expired';
    case Inactive = 'inactive';
}
