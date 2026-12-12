<?php

namespace App\Domains\Notifications;

class ArticleApproved extends NewsroomNotification
{
    protected function action(): string
    {
        return 'article_approved';
    }

    protected function title(): string
    {
        return 'আপনার সংবাদ অনুমোদিত হয়েছে';
    }

    protected function message(): string
    {
        return '“'.$this->articleTitle().'” প্রকাশের জন্য অনুমোদিত হয়েছে।';
    }
}
