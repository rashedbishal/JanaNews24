<?php

namespace App\Domains\Engagement\Enums;

enum CommentStatus: string
{
    case Pending = 'pending';
    case Approved = 'approved';
    case Rejected = 'rejected';
    case Spam = 'spam';
    case Hidden = 'hidden';

    public function label(): string
    {
        return match ($this) {
            self::Pending => 'অপেক্ষমাণ',
            self::Approved => 'অনুমোদিত',
            self::Rejected => 'প্রত্যাখ্যাত',
            self::Spam => 'স্প্যাম',
            self::Hidden => 'লুকানো',
        };
    }
}
