<?php

namespace App\Domains\Editorial\Actions;

use App\Domains\Editorial\Enums\RevisionStatus;
use App\Domains\Editorial\Models\ArticleRevision;
use App\Domains\Identity\Models\User;

class CloneRevisionAsDraft
{
    public function handle(ArticleRevision $source, User $actor): ArticleRevision
    {
        $draft = $source->replicate();
        $draft->fill([
            'version_number' => (int) $source->article->revisions()->max('version_number') + 1,
            'based_on_revision_id' => $source->getKey(),
            'status' => RevisionStatus::Draft,
            'change_type' => $source->change_type,
            'auto_flagged_material' => false,
            'flag_reasons' => null,
            'classified_by' => null,
            'classified_at' => null,
            'classification_remarks' => null,
            'edited_by' => $actor->getKey(),
            'change_summary' => null,
            'submitted_at' => null,
            'approved_by' => null,
            'approved_at' => null,
            'scheduled_at' => null,
            'published_by' => null,
            'published_at' => null,
        ]);
        $draft->save();

        return $draft;
    }
}
