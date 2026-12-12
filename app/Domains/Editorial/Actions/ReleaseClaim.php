<?php

namespace App\Domains\Editorial\Actions;

use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Models\User;

class ReleaseClaim extends ArticleWorkflowAction
{
    public function handle(Article $article, User $actor, ?string $remarks = null): Article
    {
        return $this->run(
            $article,
            $actor,
            'release',
            'release',
            $remarks,
            function (Article $lockedArticle): int {
                $revision = $this->pendingRevision($lockedArticle);
                $this->clearClaim($lockedArticle);

                if (! $this->hasPublishedVersion($lockedArticle)) {
                    $lockedArticle->status = ArticleStatus::PendingReview;
                }

                return (int) $revision->getKey();
            },
        );
    }
}
