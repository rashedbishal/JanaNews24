<?php

namespace App\Domains\Editorial\Services;

use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Notifications\ArticleWorkflowNotification;
use App\Domains\Identity\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;

class ArticleWorkflowNotifier
{
    public function afterCommit(
        Article $article,
        User $actor,
        string $action,
        int $revisionId,
        ?string $remarks,
    ): void {
        DB::afterCommit(function () use ($article, $actor, $action, $revisionId, $remarks): void {
            $userIds = [(int) $article->author_id];

            if ($action === 'submit') {
                $claimantIds = User::query()
                    ->where('is_active', true)
                    ->whereHas(
                        'roles.permissions',
                        static fn (Builder $query): Builder => $query->where('permissions.name', 'articles.claim'),
                    )
                    ->pluck('users.id')
                    ->map(static fn (int|string $id): int => (int) $id)
                    ->all();
                $userIds = [...$userIds, ...$claimantIds];
            }

            if ($action === 'reassign' && $article->assigned_editor_id !== null) {
                $userIds[] = (int) $article->assigned_editor_id;
            }

            $recipients = User::query()
                ->where('is_active', true)
                ->whereIn('id', array_values(array_unique($userIds)))
                ->where('id', '!=', $actor->getKey())
                ->get();

            if ($recipients->isEmpty()) {
                return;
            }

            Notification::send($recipients, new ArticleWorkflowNotification([
                'action' => $action,
                'article_id' => (int) $article->getKey(),
                'revision_id' => $revisionId,
                'actor_id' => (int) $actor->getKey(),
                'remarks' => $remarks,
            ]));
        });
    }
}
