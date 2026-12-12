<?php

namespace App\Domains\Notifications;

use Illuminate\Support\Facades\Route;

class CommentAwaitingModeration extends NewsroomNotification
{
    protected function action(): string
    {
        return 'comments_awaiting_moderation';
    }

    protected function title(): string
    {
        return 'নতুন মন্তব্য পর্যালোচনার অপেক্ষায়';
    }

    protected function message(): string
    {
        $count = $this->data['comment_count'] ?? 0;

        return (is_int($count) ? $count : 0).'টি মন্তব্য মডারেশনের অপেক্ষায় রয়েছে।';
    }

    protected function url(): ?string
    {
        return Route::has('admin.comments.index') ? route('admin.comments.index', [], false) : null;
    }
}
