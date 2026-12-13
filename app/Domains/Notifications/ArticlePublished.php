<?php

namespace App\Domains\Notifications;

class ArticlePublished extends NewsroomNotification
{
    protected function action(): string
    {
        return 'article_published';
    }
}
