<?php

namespace App\Domains\Notifications;

class ArticleClaimed extends NewsroomNotification
{
    protected function action(): string
    {
        return 'article_claimed';
    }
}
