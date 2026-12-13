<?php

namespace App\Domains\Editorial\Policies;

use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Enums\RevisionStatus;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Models\ArticleRevision;
use App\Domains\Identity\Models\User;

class ArticlePolicy
{
    public function create(User $user): bool
    {
        return true;
    }

    public function view(User $user, Article $article): bool
    {
        return true;
    }

    public function update(User $user, Article $article): bool
    {
        $statusAllowsEdits = in_array(
            $article->status,
            [ArticleStatus::Draft, ArticleStatus::RevisionRequested],
            true,
        );
        $currentRevision = $article->currentVersion;
        $publishedArticleHasWorkingDraft = $article->published_version_id !== null
            && $currentRevision instanceof ArticleRevision
            && $currentRevision->status === RevisionStatus::Draft;

        return $statusAllowsEdits || $publishedArticleHasWorkingDraft;
    }

    public function startPublishedEdit(User $user, Article $article): bool
    {
        return $article->status === ArticleStatus::Published
            && $article->published_version_id !== null;
    }

    public function classifyPublishedEdit(User $user, Article $article): bool
    {
        return $article->status === ArticleStatus::Published
            && $article->published_version_id !== null
            && $article->pending_revision_id === null
            && $this->currentRevisionIs($article, RevisionStatus::Draft);
    }

    public function correct(User $user, Article $article): bool
    {
        return $article->published_version_id !== null;
    }

    public function submit(User $user, Article $article): bool
    {
        if ($article->pending_revision_id !== null) {
            return false;
        }

        return in_array($article->status, [
            ArticleStatus::Draft,
            ArticleStatus::RevisionRequested,
            ArticleStatus::Published,
        ], true) && $this->currentRevisionIs($article, RevisionStatus::Draft);
    }

    public function withdraw(User $user, Article $article): bool
    {
        if (
            ! in_array($article->status, [ArticleStatus::PendingReview, ArticleStatus::Published], true)
            || $article->assigned_editor_id !== null
            || $article->claimed_at !== null
            || ! $this->pendingRevisionIs($article, RevisionStatus::PendingReview)
        ) {
            return false;
        }

        return true;
    }

    public function claim(User $user, Article $article): bool
    {
        return in_array($article->status, [ArticleStatus::PendingReview, ArticleStatus::Published], true)
            && $article->assigned_editor_id === null
            && $article->claimed_at === null
            && $this->pendingRevisionIs($article, RevisionStatus::PendingReview);
    }

    public function release(User $user, Article $article): bool
    {
        return $this->hasClaim($article);
    }

    public function reassign(User $user, Article $article): bool
    {
        return $this->hasClaim($article);
    }

    public function requestRevision(User $user, Article $article): bool
    {
        return $this->hasClaim($article);
    }

    public function approve(User $user, Article $article): bool
    {
        return $this->hasClaim($article);
    }

    public function reject(User $user, Article $article): bool
    {
        return $this->hasClaim($article);
    }

    public function reopen(User $user, Article $article): bool
    {
        return $article->status === ArticleStatus::Rejected;
    }

    private function hasClaim(Article $article): bool
    {
        return in_array($article->status, [ArticleStatus::InReview, ArticleStatus::Published], true)
            && $article->assigned_editor_id !== null
            && $article->claimed_at !== null
            && $this->pendingRevisionIs($article, RevisionStatus::PendingReview);
    }

    private function pendingRevisionIs(Article $article, RevisionStatus $status): bool
    {
        $revision = $article->pendingRevision;

        return $revision instanceof ArticleRevision && $revision->status === $status;
    }

    private function currentRevisionIs(Article $article, RevisionStatus $status): bool
    {
        $revision = $article->currentVersion;

        return $revision instanceof ArticleRevision && $revision->status === $status;
    }
}
