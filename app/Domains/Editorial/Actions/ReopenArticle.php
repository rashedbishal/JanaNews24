<?php

namespace App\Domains\Editorial\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Services\ArticleStateMachine;
use App\Domains\Editorial\Services\ArticleWorkflowNotifier;
use App\Domains\Identity\Models\User;

class ReopenArticle extends ArticleWorkflowAction
{
    public function __construct(
        ArticleStateMachine $stateMachine,
        ArticleWorkflowNotifier $notifier,
        AuditLogger $auditLogger,
        private readonly CloneRevisionAsDraft $cloneRevision,
    ) {
        parent::__construct($stateMachine, $notifier, $auditLogger);
    }

    public function handle(Article $article, User $actor): Article
    {
        return $this->run(
            $article,
            $actor,
            'reopen',
            'reopen',
            null,
            function (Article $lockedArticle) use ($actor): int {
                $revision = $this->rejectedRevision($lockedArticle);
                $draft = $this->cloneRevision->handle($revision, $actor);
                $lockedArticle->current_version_id = $draft->getKey();
                $lockedArticle->pending_revision_id = null;
                $lockedArticle->status = ArticleStatus::Draft;
                $lockedArticle->approved_by = null;
                $lockedArticle->approved_at = null;
                $this->clearClaim($lockedArticle);

                return (int) $revision->getKey();
            },
        );
    }
}
