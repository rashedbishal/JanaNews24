<?php

namespace App\Domains\Editorial\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Enums\RevisionStatus;
use App\Domains\Editorial\Exceptions\ArticleWorkflowException;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Models\ArticleRevision;
use App\Domains\Editorial\Models\ArticleWorkflow;
use App\Domains\Editorial\Services\ArticleStateMachine;
use App\Domains\Editorial\Services\ArticleWorkflowNotifier;
use App\Domains\Identity\Models\User;
use Closure;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

abstract class ArticleWorkflowAction
{
    public function __construct(
        private readonly ArticleStateMachine $stateMachine,
        private readonly ArticleWorkflowNotifier $notifier,
        protected readonly AuditLogger $auditLogger,
    ) {}

    /**
     * @param  Closure(Article): int  $transition
     */
    protected function run(
        Article $article,
        User $actor,
        string $ability,
        string $action,
        ?string $remarks,
        Closure $transition,
    ): Article {
        return DB::transaction(function () use (
            $article,
            $actor,
            $ability,
            $action,
            $remarks,
            $transition,
        ): Article {
            $lockedArticle = Article::query()
                ->whereKey($article->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            $this->stateMachine->assertCan($lockedArticle, $action);
            Gate::forUser($actor)->authorize($ability, $lockedArticle);
            $fromStatus = $lockedArticle->status->value;
            $revisionId = $transition($lockedArticle);
            $lockedArticle->save();
            $toStatus = $lockedArticle->status->value;

            ArticleWorkflow::query()->create([
                'article_id' => $lockedArticle->getKey(),
                'revision_id' => $revisionId,
                'actor_id' => $actor->getKey(),
                'from_status' => $fromStatus,
                'to_status' => $toStatus,
                'action' => $action,
                'remarks' => $remarks,
                'created_at' => now(),
            ]);

            $this->notifier->afterCommit($lockedArticle, $actor, $action, $revisionId, $remarks);

            return $lockedArticle->refresh();
        });
    }

    protected function currentDraftRevision(Article $article): ArticleRevision
    {
        $revision = ArticleRevision::query()
            ->whereKey($article->current_version_id)
            ->where('article_id', $article->getKey())
            ->lockForUpdate()
            ->first();

        if (! $revision instanceof ArticleRevision || $revision->status !== RevisionStatus::Draft) {
            throw ArticleWorkflowException::invalidRevision('জমা দেওয়ার জন্য কার্যকর খসড়া পাওয়া যায়নি।');
        }

        return $revision;
    }

    protected function pendingRevision(Article $article): ArticleRevision
    {
        $revision = ArticleRevision::query()
            ->whereKey($article->pending_revision_id)
            ->where('article_id', $article->getKey())
            ->lockForUpdate()
            ->first();

        if (
            ! $revision instanceof ArticleRevision
            || $revision->status !== RevisionStatus::PendingReview
        ) {
            throw ArticleWorkflowException::invalidRevision('পর্যালোচনার অপেক্ষায় থাকা সংস্করণটি পাওয়া যায়নি।');
        }

        return $revision;
    }

    protected function rejectedRevision(Article $article): ArticleRevision
    {
        $revision = ArticleRevision::query()
            ->whereKey($article->current_version_id)
            ->where('article_id', $article->getKey())
            ->lockForUpdate()
            ->first();

        if (! $revision instanceof ArticleRevision || $revision->status !== RevisionStatus::Rejected) {
            throw ArticleWorkflowException::invalidRevision('পুনরায় খোলার জন্য প্রত্যাখ্যাত সংস্করণটি পাওয়া যায়নি।');
        }

        return $revision;
    }

    protected function clearClaim(Article $article): void
    {
        $article->assigned_editor_id = null;
        $article->claimed_at = null;
        $article->review_deadline_at = null;
    }

    protected function hasPublishedVersion(Article $article): bool
    {
        return $article->published_version_id !== null;
    }

    protected function restoreSubmissionStatus(Article $article): void
    {
        $article->status = $this->hasPublishedVersion($article)
            ? ArticleStatus::Published
            : ArticleStatus::Draft;
    }
}
