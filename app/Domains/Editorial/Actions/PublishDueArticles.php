<?php

namespace App\Domains\Editorial\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Events\ArticlePublished;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Services\ArticleStateMachine;
use App\Domains\Identity\Enums\AdminPermission;
use App\Domains\Notifications\ScheduledPublishFailed;
use App\Domains\Notifications\Services\NotificationRecipientResolver;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Notification;
use Throwable;

class PublishDueArticles
{
    public function __construct(
        private readonly ArticleStateMachine $stateMachine,
        private readonly AuditLogger $auditLogger,
        private readonly NotificationRecipientResolver $recipients,
    ) {}

    public function handle(): int
    {
        $articleIds = DB::transaction(static fn (): array => Article::query()
            ->dueForPublication()
            ->orderBy('go_live_at')
            ->orderBy('id')
            ->limit(50)
            ->lock('for update skip locked')
            ->pluck('id')
            ->map(static fn (int|string $id): int => (int) $id)
            ->all());
        $publishedCount = 0;
        $failures = [];

        foreach ($articleIds as $articleId) {
            try {
                $published = DB::transaction(function () use ($articleId): bool {
                    $article = Article::query()
                        ->whereKey($articleId)
                        ->lockForUpdate()
                        ->firstOrFail();

                    if ($article->go_live_at === null || $article->go_live_at->isFuture()) {
                        return false;
                    }

                    $this->stateMachine->assertCanPublishNow($article);
                    $scheduledAt = $article->go_live_at;
                    $article->status = ArticleStatus::Published;
                    $article->published_at ??= $scheduledAt;
                    $article->save();
                    $this->auditLogger->log('article.scheduled_published', $article, [
                        'status' => ArticleStatus::Scheduled->value,
                    ], [
                        'status' => ArticleStatus::Published->value,
                        'published_at' => $article->published_at?->toIso8601String(),
                        'go_live_at' => $article->go_live_at?->toIso8601String(),
                    ]);

                    DB::afterCommit(static function () use ($article): void {
                        ArticlePublished::dispatch((int) $article->getKey(), null);
                    });

                    return true;
                });

                if ($published) {
                    $publishedCount++;
                }
            } catch (Throwable $exception) {
                $article = Article::query()->find($articleId);
                $failures[] = [
                    'article_id' => $articleId,
                    'article_title' => $article?->title,
                    'exception' => $exception,
                ];
            }
        }

        foreach ($failures as $failure) {
            Log::error('Scheduled article publication failed.', [
                'article_id' => $failure['article_id'],
                'exception' => $failure['exception'],
            ]);

            try {
                Notification::send($this->recipients->withPermission(
                    AdminPermission::ArticlesEdit,
                ), new ScheduledPublishFailed([
                    'article_id' => $failure['article_id'],
                    'article_title' => $failure['article_title'],
                ]));
            } catch (Throwable $notificationException) {
                Log::error('Could not notify staff about a failed scheduled publish.', [
                    'article_id' => $failure['article_id'],
                    'exception' => $notificationException,
                ]);
            }
        }

        return $publishedCount;
    }
}
