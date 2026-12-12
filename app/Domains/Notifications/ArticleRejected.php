<?php

namespace App\Domains\Notifications;

class ArticleRejected extends NewsroomNotification
{
    protected function action(): string
    {
        return 'article_rejected';
    }

    protected function title(): string
    {
        return 'আপনার সংবাদ প্রত্যাখ্যাত হয়েছে';
    }

    protected function message(): string
    {
        $remarks = $this->data['remarks'] ?? null;

        return '“'.$this->articleTitle().'” — '.(is_string($remarks) && $remarks !== '' ? $remarks : 'সংবাদটি প্রত্যাখ্যাত হয়েছে।');
    }
}
