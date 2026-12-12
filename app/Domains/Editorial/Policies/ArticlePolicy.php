<?php

namespace App\Domains\Editorial\Policies;

use App\Domains\Contributors\Models\Contributor;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Enums\RevisionStatus;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Models\ArticleRevision;
use App\Domains\Identity\Models\User;

class ArticlePolicy
{
    public function create(User $user): bool
    {
        return $user->hasPermission('articles.create');
    }

    public function view(User $user, Article $article): bool
    {
        return $user->hasAnyPermission(['articles.edit_any', 'articles.edit_published', 'articles.publish'])
            || (
                (int) $article->author_id === (int) $user->getKey()
                && $user->hasPermission('articles.edit_own')
            )
            || (
                $user->hasAnyPermission([
                    'articles.claim',
                    'articles.review',
                    'articles.approve',
                    'articles.reassign',
                ])
                && $this->hasPendingReview($article)
            );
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

        if (! $statusAllowsEdits && ! $publishedArticleHasWorkingDraft) {
            return false;
        }

        return $user->hasPermission('articles.edit_any')
            || ($publishedArticleHasWorkingDraft && $user->hasPermission('articles.edit_published'))
            || (
                (int) $article->author_id === (int) $user->getKey()
                && $user->hasPermission('articles.edit_own')
            );
    }

    public function startPublishedEdit(User $user, Article $article): bool
    {
        return $article->status === ArticleStatus::Published
            && $article->published_version_id !== null
            && (
                $user->hasAnyPermission(['articles.edit_any', 'articles.edit_published'])
                || (
                    (int) $article->author_id === (int) $user->getKey()
                    && $user->hasPermission('articles.edit_own')
                )
            );
    }

    public function classifyPublishedEdit(User $user, Article $article): bool
    {
        return $article->status === ArticleStatus::Published
            && $article->published_version_id !== null
            && $article->pending_revision_id === null
            && $this->currentRevisionIs($article, RevisionStatus::Draft)
            && (
                $user->hasAnyPermission(['articles.edit_any', 'articles.edit_published'])
                || (
                    (int) $article->author_id === (int) $user->getKey()
                    && $user->hasPermission('articles.edit_own')
                )
            );
    }

    public function correct(User $user, Article $article): bool
    {
        return $user->hasPermission('articles.correct')
            && $article->published_version_id !== null;
    }

    public function submit(User $user, Article $article): bool
    {
        if (
            ! $user->hasPermission('articles.submit')
            || ! $this->isOwnerOrEditor($user, $article)
            || $article->pending_revision_id !== null
        ) {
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
            ! $user->hasPermission('articles.submit')
            || ! in_array($article->status, [ArticleStatus::PendingReview, ArticleStatus::Published], true)
            || $article->assigned_editor_id !== null
            || $article->claimed_at !== null
            || ! $this->pendingRevisionIs($article, RevisionStatus::PendingReview)
        ) {
            return false;
        }

        $submitterId = $article->workflows()
            ->where('action', 'submit')
            ->latest('id')
            ->value('actor_id');

        return $user->hasPermission('articles.edit_any')
            || (int) $submitterId === (int) $user->getKey();
    }

    public function claim(User $user, Article $article): bool
    {
        return $user->hasPermission('articles.claim')
            && in_array($article->status, [ArticleStatus::PendingReview, ArticleStatus::Published], true)
            && $article->assigned_editor_id === null
            && $article->claimed_at === null
            && $this->pendingRevisionIs($article, RevisionStatus::PendingReview);
    }

    public function release(User $user, Article $article): bool
    {
        return $this->hasClaim($article)
            && (
                (int) $article->assigned_editor_id === (int) $user->getKey()
                || $user->hasPermission('articles.reassign')
            );
    }

    public function reassign(User $user, Article $article): bool
    {
        return $user->hasPermission('articles.reassign') && $this->hasClaim($article);
    }

    public function requestRevision(User $user, Article $article): bool
    {
        return $user->hasPermission('articles.review')
            && (int) $article->assigned_editor_id === (int) $user->getKey()
            && $this->hasClaim($article);
    }

    public function approve(User $user, Article $article): bool
    {
        return $user->hasPermission('articles.approve')
            && (int) $article->assigned_editor_id === (int) $user->getKey()
            && $this->hasClaim($article)
            && (int) $article->author_id !== (int) $user->getKey()
            && ! $this->isBylineUser($user, $article);
    }

    public function reject(User $user, Article $article): bool
    {
        return $user->hasPermission('articles.approve')
            && (int) $article->assigned_editor_id === (int) $user->getKey()
            && $this->hasClaim($article);
    }

    public function reopen(User $user, Article $article): bool
    {
        return $user->hasPermission('articles.edit_any')
            && $article->status === ArticleStatus::Rejected;
    }

    private function isOwnerOrEditor(User $user, Article $article): bool
    {
        return (int) $article->author_id === (int) $user->getKey()
            || $user->hasPermission('articles.edit_any');
    }

    private function hasPendingReview(Article $article): bool
    {
        return in_array($article->status, [
            ArticleStatus::PendingReview,
            ArticleStatus::InReview,
            ArticleStatus::Published,
        ], true) && $this->pendingRevisionIs($article, RevisionStatus::PendingReview);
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

    private function isBylineUser(User $user, Article $article): bool
    {
        $revision = $article->pendingRevision;

        if (! $revision instanceof ArticleRevision) {
            return false;
        }

        $contributorIds = collect($revision->authors_snapshot ?? [])
            ->pluck('contributor_id')
            ->filter(static fn (mixed $id): bool => is_int($id) || ctype_digit((string) $id))
            ->map(static fn (mixed $id): int => (int) $id)
            ->unique()
            ->values()
            ->all();

        return $contributorIds !== []
            && Contributor::query()
                ->whereIn('id', $contributorIds)
                ->where('user_id', $user->getKey())
                ->exists();
    }
}
