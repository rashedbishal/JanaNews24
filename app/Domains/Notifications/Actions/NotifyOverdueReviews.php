<?php

namespace App\Domains\Notifications\Actions;

use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Enums\RevisionStatus;
use App\Domains\Editorial\Models\Article;
use App\Domains\Notifications\ReviewOverdue;
use App\Domains\Notifications\Services\NotificationRecipientResolver;
use Illuminate\Support\Facades\Notification;

class NotifyOverdueReviews
{
    public function __construct(private readonly NotificationRecipientResolver $recipients) {}

    public function handle(): int
    {
        $recipients = $this->recipients->withAnyPermission(['articles.reassign']);
        if ($recipients->isEmpty()) {
            return 0;
        }

        $count = 0;

        Article::query()
            ->whereIn('status', [ArticleStatus::InReview->value, ArticleStatus::Published->value])
            ->whereNotNull('assigned_editor_id')
            ->whereNotNull('pending_revision_id')
            ->where('review_deadline_at', '<=', now())
            ->whereHas('pendingRevision', static fn ($query) => $query
                ->where('status', RevisionStatus::PendingReview->value))
            ->with('pendingRevision:id,title')
            ->orderBy('id')
            ->chunkById(100, function ($articles) use ($recipients, &$count): void {
                foreach ($articles as $article) {
                    Notification::send($recipients, new ReviewOverdue([
                        'article_id' => (int) $article->getKey(),
                        'revision_id' => (int) $article->pending_revision_id,
                        'article_title' => $article->pendingRevision->title,
                    ]));
                    $count++;
                }
            });

        return $count;
    }
}
