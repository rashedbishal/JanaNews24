<?php

namespace App\Domains\Notifications\Actions;

use App\Domains\Engagement\Enums\CommentStatus;
use App\Domains\Engagement\Models\Comment;
use App\Domains\Identity\Enums\AdminPermission;
use App\Domains\Notifications\CommentAwaitingModeration;
use App\Domains\Notifications\Services\NotificationRecipientResolver;
use Illuminate\Support\Facades\Notification;

class NotifyCommentModerators
{
    public function __construct(private readonly NotificationRecipientResolver $recipients) {}

    public function handle(): int
    {
        $commentCount = Comment::query()
            ->where('status', CommentStatus::Pending->value)
            ->where('created_at', '>=', now()->subMinutes(15))
            ->where('created_at', '<=', now())
            ->count();

        if ($commentCount === 0) {
            return 0;
        }

        $recipients = $this->recipients->withPermission(
            AdminPermission::CommentsModerate,
        );
        if ($recipients->isEmpty()) {
            return 0;
        }

        Notification::send($recipients, new CommentAwaitingModeration([
            'comment_count' => $commentCount,
        ]));

        return $commentCount;
    }
}
