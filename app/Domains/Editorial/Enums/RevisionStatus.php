<?php

namespace App\Domains\Editorial\Enums;

enum RevisionStatus: string
{
    case Draft = 'draft';
    case PendingReview = 'pending_review';
    case Approved = 'approved';
    case Published = 'published';
    case Rejected = 'rejected';
    case Superseded = 'superseded';

    public function label(): string
    {
        return match ($this) {
            self::Draft => 'খসড়া',
            self::PendingReview => 'পর্যালোচনার অপেক্ষায়',
            self::Approved => 'অনুমোদিত',
            self::Published => 'প্রকাশিত',
            self::Rejected => 'প্রত্যাখ্যাত',
            self::Superseded => 'প্রতিস্থাপিত',
        };
    }
}
