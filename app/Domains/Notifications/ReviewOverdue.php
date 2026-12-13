<?php

namespace App\Domains\Notifications;

class ReviewOverdue extends NewsroomNotification
{
    protected function action(): string
    {
        return 'review_overdue';
    }
}
