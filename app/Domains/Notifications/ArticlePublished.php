<?php

namespace App\Domains\Notifications;

class ArticlePublished extends NewsroomNotification
{
    protected function action(): string
    {
        return 'article_published';
    }

    protected function title(): string
    {
        return 'আপনার সংবাদ প্রকাশিত হয়েছে';
    }

    protected function message(): string
    {
        return '“'.$this->articleTitle().'” এখন প্রকাশিত।';
    }
}
