<?php

namespace App\Domains\Editorial\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Events\ArticlePublished;
use App\Domains\Editorial\Exceptions\ArticleStateException;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Services\ArticleStateMachine;
use App\Domains\Identity\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class PublishScheduledArticle
{
    public function __construct(
        private readonly ArticleStateMachine $stateMachine,
        private readonly AuditLogger $auditLogger,
    ) {}

    public function handle(Article $article, User $actor): Article
    {
        return DB::transaction(function () use ($article, $actor): Article {
            $lockedArticle = Article::query()
                ->whereKey($article->getKey())
                ->lockForUpdate()
                ->firstOrFail();
            $this->stateMachine->assertCanPublishNow($lockedArticle);
            Gate::forUser($actor)->authorize('updateDirectly', $lockedArticle);

            if ($lockedArticle->status !== ArticleStatus::Scheduled) {
                throw ArticleStateException::invalidTransition('publish', $lockedArticle->status->value);
            }

            $oldStatus = $lockedArticle->status->value;
            $now = now();
            $lockedArticle->status = ArticleStatus::Published;
            $lockedArticle->go_live_at = $now;
            $lockedArticle->published_at ??= $now;
            $lockedArticle->save();

            $this->auditLogger->log('article.published', $lockedArticle, [
                'status' => $oldStatus,
            ], [
                'status' => ArticleStatus::Published->value,
                'published_at' => $lockedArticle->published_at->toIso8601String(),
                'go_live_at' => $lockedArticle->go_live_at->toIso8601String(),
            ]);

            DB::afterCommit(static function () use ($lockedArticle, $actor): void {
                ArticlePublished::dispatch(
                    (int) $lockedArticle->getKey(),
                    (int) $actor->getKey(),
                );
            });

            return $lockedArticle->refresh();
        });
    }
}
