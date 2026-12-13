<?php

namespace App\Domains\Notifications;

class ArticleApproved extends NewsroomNotification
{
    protected function action(): string
    {
        return 'article_approved';
    }
}
