<?php

namespace App\Domains\Notifications;

class ArticleSubmitted extends NewsroomNotification
{
    protected function action(): string
    {
        return 'article_submitted';
    }

    protected function title(): string
    {
        return 'নতুন সংবাদ পর্যালোচনার জন্য জমা হয়েছে';
    }

    protected function message(): string
    {
        return '“'.$this->articleTitle().'” পর্যালোচনার অপেক্ষায় রয়েছে।';
    }
}
