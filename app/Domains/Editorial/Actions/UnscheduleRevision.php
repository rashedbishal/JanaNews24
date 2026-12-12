<?php

namespace App\Domains\Editorial\Actions;

use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Enums\RevisionStatus;
use App\Domains\Editorial\Exceptions\ArticleWorkflowException;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Models\ArticleRevision;
use App\Domains\Editorial\Models\ArticleWorkflow;
use App\Domains\Identity\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class UnscheduleRevision
{
    public function handle(Article $article, User $actor): Article
    {
        return DB::transaction(function () use ($article, $actor): Article {
            $lockedArticle = Article::query()->whereKey($article->getKey())->lockForUpdate()->firstOrFail();
            Gate::forUser($actor)->authorize('articles.publish');

            $revision = ArticleRevision::query()
                ->whereKey($lockedArticle->pending_revision_id)
                ->where('article_id', $lockedArticle->getKey())
                ->lockForUpdate()
                ->first();

            if (
                ! $revision instanceof ArticleRevision
                || $revision->status !== RevisionStatus::Approved
                || $revision->scheduled_at === null
                || ! in_array($lockedArticle->status, [ArticleStatus::Scheduled, ArticleStatus::Published], true)
            ) {
                throw ArticleWorkflowException::invalidTransition('unschedule', $lockedArticle->status->value);
            }

            $from = $lockedArticle->status->value;
            $revision->scheduled_at = null;
            $revision->save();
            $lockedArticle->scheduled_at = null;
            if ($lockedArticle->published_version_id === null) {
                $lockedArticle->status = ArticleStatus::Approved;
            }
            $lockedArticle->save();

            ArticleWorkflow::query()->create([
                'article_id' => $lockedArticle->getKey(),
                'revision_id' => $revision->getKey(),
                'actor_id' => $actor->getKey(),
                'from_status' => $from,
                'to_status' => $lockedArticle->status->value,
                'action' => 'unschedule',
                'created_at' => now(),
            ]);

            return $lockedArticle->refresh();
        });
    }
}
