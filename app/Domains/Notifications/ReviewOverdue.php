<?php

namespace App\Domains\Notifications;

class ReviewOverdue extends NewsroomNotification
{
    protected function action(): string
    {
        return 'review_overdue';
    }

    protected function title(): string
    {
        return 'পর্যালোচনার সময়সীমা পেরিয়ে গেছে';
    }

    protected function message(): string
    {
        return '“'.$this->articleTitle().'” পর্যালোচনার সময়সীমা অতিক্রম করেছে।';
    }
}
