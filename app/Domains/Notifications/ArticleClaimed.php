<?php

namespace App\Domains\Notifications;

class ArticleClaimed extends NewsroomNotification
{
    protected function action(): string
    {
        return 'article_claimed';
    }

    protected function title(): string
    {
        return 'আপনার সংবাদ পর্যালোচনার জন্য দাবি করা হয়েছে';
    }

    protected function message(): string
    {
        return '“'.$this->articleTitle().'” পর্যালোচনা শুরু হয়েছে।';
    }
}
