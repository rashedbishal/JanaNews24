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
        return $user->hasPermission('articles.create');
    }

    public function view(User $user, Article $article): bool
    {
        return $user->hasPermission('articles.edit_any')
            || (
                (int) $article->author_id === (int) $user->getKey()
                && $user->hasPermission('articles.edit_own')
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
            || (
                (int) $article->author_id === (int) $user->getKey()
                && $user->hasPermission('articles.edit_own')
            );
    }
}
