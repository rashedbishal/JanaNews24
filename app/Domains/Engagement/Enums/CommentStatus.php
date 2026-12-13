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
        return __("admin.enums.comment_status.{$this->value}");
    }
}
