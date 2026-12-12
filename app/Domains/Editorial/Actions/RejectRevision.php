<?php

namespace App\Domains\Editorial\Actions;

use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Enums\RevisionStatus;
use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Models\User;
use Illuminate\Validation\ValidationException;

class RejectRevision extends ArticleWorkflowAction
{
    public function handle(Article $article, User $actor, string $remarks): Article
    {
        if (trim($remarks) === '') {
            throw ValidationException::withMessages([
                'remarks' => 'প্রত্যাখ্যানের কারণ লিখুন।',
            ]);
        }

        return $this->run(
            $article,
            $actor,
            'reject',
            'reject',
            $remarks,
            function (Article $lockedArticle) use ($remarks): int {
                $fromStatus = $lockedArticle->status->value;
                $revision = $this->pendingRevision($lockedArticle);
                $revision->status = RevisionStatus::Rejected;
                $revision->save();
                $lockedArticle->pending_revision_id = null;
                $this->clearClaim($lockedArticle);

                if (! $this->hasPublishedVersion($lockedArticle)) {
                    $lockedArticle->status = ArticleStatus::Rejected;
                }

                $this->auditLogger->log('article.reject', $lockedArticle, [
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
