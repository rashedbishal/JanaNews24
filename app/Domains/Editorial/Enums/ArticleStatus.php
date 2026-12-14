<?php

namespace App\Domains\Editorial\Enums;

enum ArticleStatus: string
{
    case Scheduled = 'scheduled';
    case Published = 'published';
    case Archived = 'archived';

    public function label(): string
    {
        return __("admin.enums.article_status.{$this->value}");
    }
}
