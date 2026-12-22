<?php

namespace App\Domains\NoticeStrip\Enums;

enum NoticeStripStatus: string
{
    case Live = 'live';
    case Scheduled = 'scheduled';
    case Expired = 'expired';
    case Inactive = 'inactive';
}
