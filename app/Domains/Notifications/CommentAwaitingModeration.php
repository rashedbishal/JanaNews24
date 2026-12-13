<?php

namespace App\Domains\Notifications;

use Illuminate\Support\Facades\Route;

class CommentAwaitingModeration extends NewsroomNotification
{
    protected function action(): string
    {
        return 'comments_awaiting_moderation';
    }

    protected function url(): ?string
    {
        return Route::has('admin.comments.index') ? route('admin.comments.index', [], false) : null;
    }
}
