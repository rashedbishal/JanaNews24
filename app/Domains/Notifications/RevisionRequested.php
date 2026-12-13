<?php

namespace App\Domains\Notifications;

class RevisionRequested extends NewsroomNotification
{
    protected function action(): string
    {
        return 'revision_requested';
    }
}
