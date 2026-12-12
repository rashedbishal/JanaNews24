<?php

namespace App\Domains\Editorial\Actions;

use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Enums\RevisionStatus;
use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Models\User;

class ApproveRevision extends ArticleWorkflowAction
{
    public function handle(Article $article, User $actor, ?string $remarks = null): Article
    {
        return $this->run(
            $article,
            $actor,
            'approve',
            'approve',
            $remarks,
            function (Article $lockedArticle) use ($actor, $remarks): int {
                $fromStatus = $lockedArticle->status->value;
                $revision = $this->pendingRevision($lockedArticle);
                $revision->status = RevisionStatus::Approved;
                $revision->approved_by = $actor->getKey();
                $revision->approved_at = now();
                $revision->save();

                $lockedArticle->approved_by = $actor->getKey();
                $lockedArticle->approved_at = now();

                if (! $this->hasPublishedVersion($lockedArticle)) {
                    $lockedArticle->status = ArticleStatus::Approved;
                }

                $this->clearClaim($lockedArticle);
                $this->auditLogger->log('article.approve', $lockedArticle, [
                    'status' => $fromStatus,
                ], [
                    'status' => $lockedArticle->status->value,
                    'revision_id' => $revision->getKey(),
                    'remarks' => $remarks,
                ]);

                return (int) $revision->getKey();
            },
        );
    }
}
