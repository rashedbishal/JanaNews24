<?php

namespace App\Domains\Editorial\Actions;

use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Models\User;
use Illuminate\Validation\ValidationException;

class ReassignClaim extends ArticleWorkflowAction
{
    public function handle(
        Article $article,
        User $actor,
        User $assignee,
        ?string $remarks = null,
    ): Article {
        return $this->run(
            $article,
            $actor,
            'reassign',
            'reassign',
            $remarks,
            function (Article $lockedArticle) use ($assignee, $remarks): int {
                $revision = $this->pendingRevision($lockedArticle);

                if (! $assignee->is_active || ! $assignee->hasPermission('articles.claim')) {
                    throw ValidationException::withMessages([
                        'assigned_editor_id' => 'নির্বাচিত কর্মীর সংবাদ দাবি করার অনুমতি নেই।',
                    ]);
                }

                $oldAssigneeId = $lockedArticle->assigned_editor_id;
                $lockedArticle->assigned_editor_id = $assignee->getKey();
                $lockedArticle->claimed_at = now();

                $this->auditLogger->log('article.reassign', $lockedArticle, [
                    'assigned_editor_id' => $oldAssigneeId,
                ], [
                    'assigned_editor_id' => $assignee->getKey(),
                    'remarks' => $remarks,
                ]);

                return (int) $revision->getKey();
            },
        );
    }
}
