<?php

namespace App\Domains\Editorial\Enums;

enum ArticleStatus: string
{
    case Draft = 'draft';
    case PendingReview = 'pending_review';
    case InReview = 'in_review';
    case RevisionRequested = 'revision_requested';
    case Approved = 'approved';
    case Scheduled = 'scheduled';
    case Published = 'published';
    case Rejected = 'rejected';
    case Archived = 'archived';

    public function label(): string
    {
        return match ($this) {
            self::Draft => 'খসড়া',
            self::PendingReview => 'পর্যালোচনার অপেক্ষায়',
            self::InReview => 'পর্যালোচনাধীন',
            self::RevisionRequested => 'সংশোধন প্রয়োজন',
            self::Approved => 'অনুমোদিত',
            self::Scheduled => 'নির্ধারিত',
            self::Published => 'প্রকাশিত',
            self::Rejected => 'প্রত্যাখ্যাত',
            self::Archived => 'আর্কাইভ করা',
        };
    }
}
