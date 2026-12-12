<?php

namespace App\Domains\Notifications;

class ScheduledPublishFailed extends NewsroomNotification
{
    protected function action(): string
    {
        return 'scheduled_publish_failed';
    }

    protected function title(): string
    {
        return 'নির্ধারিত সংবাদ প্রকাশ করা যায়নি';
    }

    protected function message(): string
    {
        return '“'.$this->articleTitle().'” নির্ধারিত সময়ে প্রকাশ করা যায়নি। পুনরায় চেষ্টা করুন।';
    }
}
