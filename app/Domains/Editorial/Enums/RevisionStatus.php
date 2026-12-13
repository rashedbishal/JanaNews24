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
        return __("admin.enums.revision_status.{$this->value}");
    }
}
