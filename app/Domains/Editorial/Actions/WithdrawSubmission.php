<?php

namespace App\Domains\Editorial\Actions;

use App\Domains\Editorial\Enums\RevisionStatus;
use App\Domains\Editorial\Exceptions\ArticleWorkflowException;
use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Models\User;

class WithdrawSubmission extends ArticleWorkflowAction
{
    public function handle(Article $article, User $actor): Article
    {
        return $this->run(
            $article,
            $actor,
            'withdraw',
            'withdraw',
            null,
            function (Article $lockedArticle): int {
                if (
                    $lockedArticle->assigned_editor_id !== null
                    || $lockedArticle->claimed_at !== null
                ) {
                    throw ArticleWorkflowException::invalidTransition('withdraw', $lockedArticle->status->value);
                }

                $revision = $this->pendingRevision($lockedArticle);
                $revision->status = RevisionStatus::Draft;
                $revision->save();
                $lockedArticle->pending_revision_id = null;
                $this->restoreSubmissionStatus($lockedArticle);

                return (int) $revision->getKey();
            },
        );
    }
}
