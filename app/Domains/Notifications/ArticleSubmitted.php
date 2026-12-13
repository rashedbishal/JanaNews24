<?php

namespace App\Domains\Notifications;

class ArticleSubmitted extends NewsroomNotification
{
    protected function action(): string
    {
        return 'article_submitted';
    }
}
