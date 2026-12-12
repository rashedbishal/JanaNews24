<?php

namespace App\Domains\Editorial\Actions;

use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Enums\RevisionStatus;
use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Models\User;
use App\Domains\Notifications\ScheduledPublishFailed;
use App\Domains\Notifications\Services\NotificationRecipientResolver;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Notification;
use Throwable;

class PublishDueArticles
{
    public function __construct(
        private readonly PublishRevision $publishRevision,
        private readonly NotificationRecipientResolver $recipients,
    ) {}

    public function handle(): int
    {
        return DB::transaction(function (): int {
            $articles = Article::query()
                ->whereIn('status', [ArticleStatus::Scheduled->value, ArticleStatus::Published->value])
                ->whereHas('pendingRevision', static fn ($query) => $query
                    ->where('status', RevisionStatus::Approved->value)
                    ->whereNotNull('scheduled_at')
                    ->where('scheduled_at', '<=', now()))
                ->orderBy('scheduled_at')
                ->limit(50)
                ->lock('for update skip locked')
                ->get();
            $publishedCount = 0;

            foreach ($articles as $article) {
                $revision = $article->pendingRevision;
                try {
                    $this->publishRevision->handle($article, (int) $article->pending_revision_id);
                    $publishedCount++;
                } catch (Throwable $exception) {
                    Log::error('Scheduled article publication failed.', [
                        'article_id' => $article->getKey(),
                        'revision_id' => $article->pending_revision_id,
                        'exception' => $exception,
                    ]);

                    try {
                        $schedulerId = DB::table('article_workflows')
                            ->where('article_id', $article->getKey())
                            ->where('revision_id', $article->pending_revision_id)
                            ->where('action', 'schedule')
                            ->latest('created_at')
                            ->value('actor_id');
                        $userIds = [
                            ...$this->recipients->withAnyPermission(['articles.publish'])->modelKeys(),
                            ...($schedulerId !== null
                                ? [(int) $schedulerId]
                                : ($revision?->editor instanceof User && $revision->editor->is_active
                                    ? [(int) $revision->editor->getKey()]
                                    : [])),
                        ];
                        $users = User::query()
                            ->where('is_active', true)
                            ->whereIn('id', array_unique($userIds))
                            ->get();

                        Notification::send($users, new ScheduledPublishFailed([
                            'article_id' => (int) $article->getKey(),
                            'revision_id' => (int) $article->pending_revision_id,
                            'article_title' => $article->title,
                        ]));
                    } catch (Throwable $notificationException) {
                        Log::error('Could not notify staff about a failed scheduled publish.', [
                            'article_id' => $article->getKey(),
                            'revision_id' => $article->pending_revision_id,
                            'exception' => $notificationException,
                        ]);
                    }
                }
            }

            return $publishedCount;
        });
    }
}
