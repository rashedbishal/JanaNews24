<?php

namespace App\Domains\Notifications;

class ScheduledPublishFailed extends NewsroomNotification
{
    protected function action(): string
    {
        return 'scheduled_publish_failed';
    }
}
