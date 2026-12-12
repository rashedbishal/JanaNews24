<?php

namespace App\Domains\Editorial\Services;

use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Notifications\ArticleWorkflowNotification;
use App\Domains\Identity\Models\User;
use App\Domains\Notifications\ArticleApproved;
use App\Domains\Notifications\ArticleClaimed;
use App\Domains\Notifications\ArticleRejected;
use App\Domains\Notifications\ArticleSubmitted;
use App\Domains\Notifications\RevisionRequested;
use App\Domains\Notifications\Services\NotificationRecipientResolver;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;

class ArticleWorkflowNotifier
{
    public function __construct(private readonly NotificationRecipientResolver $recipients) {}

    public function afterCommit(
        Article $article,
        User $actor,
        string $action,
        int $revisionId,
        ?string $remarks,
    ): void {
        DB::afterCommit(function () use ($article, $actor, $action, $revisionId, $remarks): void {
            if ($action === 'reassign' && $article->assigned_editor_id !== null) {
                $recipient = User::query()
                    ->whereKey($article->assigned_editor_id)
                    ->where('is_active', true)
                    ->where('id', '!=', $actor->getKey())
                    ->first();

                if ($recipient !== null) {
                    $recipient->notify(new ArticleWorkflowNotification([
                        'action' => $action,
                        'article_id' => (int) $article->getKey(),
                        'revision_id' => $revisionId,
                        'actor_id' => (int) $actor->getKey(),
                        'remarks' => $remarks,
                    ]));
                }

                return;
            }

            $userIds = match ($action) {
                'submit' => $this->recipients->withAnyPermission(['articles.claim'])->modelKeys(),
                'claim', 'request_revision', 'reject' => [(int) $article->author_id],
                'approve' => [
                    (int) $article->author_id,
                    ...($article->status !== ArticleStatus::Published
                        ? $this->recipients->withAnyPermission(['articles.publish'])->modelKeys()
                        : []),
                ],
                default => [],
            };

            $recipients = User::query()
                ->where('is_active', true)
                ->whereIn('id', array_values(array_unique($userIds)))
                ->where('id', '!=', $actor->getKey())
                ->get();

            if ($recipients->isEmpty()) {
                return;
            }

            $data = [
                'article_id' => (int) $article->getKey(),
                'revision_id' => $revisionId,
                'actor_id' => (int) $actor->getKey(),
                'remarks' => $remarks,
                'article_title' => $article->title,
            ];

            $notification = match ($action) {
                'submit' => new ArticleSubmitted($data),
                'claim' => new ArticleClaimed($data),
                'request_revision' => new RevisionRequested($data),
                'approve' => new ArticleApproved($data),
                'reject' => new ArticleRejected($data),
                default => null,
            };

            if ($notification !== null) {
                Notification::send($recipients, $notification);
            }
        });
    }
}
