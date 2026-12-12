<?php

namespace App\Domains\Editorial\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Enums\RevisionStatus;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Services\ArticleStateMachine;
use App\Domains\Editorial\Services\ArticleWorkflowNotifier;
use App\Domains\Identity\Models\User;
use Illuminate\Validation\ValidationException;

class RequestRevision extends ArticleWorkflowAction
{
    public function __construct(
        ArticleStateMachine $stateMachine,
        ArticleWorkflowNotifier $notifier,
        AuditLogger $auditLogger,
        private readonly CloneRevisionAsDraft $cloneRevision,
    ) {
        parent::__construct($stateMachine, $notifier, $auditLogger);
    }

    public function handle(Article $article, User $actor, string $remarks): Article
    {
        if (trim($remarks) === '') {
            throw ValidationException::withMessages([
                'remarks' => 'সংশোধনের জন্য কারণ লিখুন।',
            ]);
        }

        return $this->run(
            $article,
            $actor,
            'requestRevision',
            'request_revision',
            $remarks,
            function (Article $lockedArticle) use ($actor): int {
                $revision = $this->pendingRevision($lockedArticle);
                $revision->status = RevisionStatus::Rejected;
                $revision->save();
                $draft = $this->cloneRevision->handle($revision, $actor);

                $lockedArticle->current_version_id = $draft->getKey();
                $lockedArticle->pending_revision_id = null;
                $this->clearClaim($lockedArticle);

                if (! $this->hasPublishedVersion($lockedArticle)) {
                    $lockedArticle->status = ArticleStatus::RevisionRequested;
                }

                return (int) $revision->getKey();
            },
        );
    }
}
