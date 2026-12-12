<?php

namespace App\Domains\Notifications;

class RevisionRequested extends NewsroomNotification
{
    protected function action(): string
    {
        return 'revision_requested';
    }

    protected function title(): string
    {
        return 'সংবাদে সংশোধন চাওয়া হয়েছে';
    }

    protected function message(): string
    {
        $remarks = $this->data['remarks'] ?? null;

        return '“'.$this->articleTitle().'” — '.(is_string($remarks) && $remarks !== '' ? $remarks : 'সংশোধন করে আবার জমা দিন।');
    }
}
