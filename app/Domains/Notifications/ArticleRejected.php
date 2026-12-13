<?php

namespace App\Domains\Notifications;

class ArticleRejected extends NewsroomNotification
{
    protected function action(): string
    {
        return 'article_rejected';
    }
}
