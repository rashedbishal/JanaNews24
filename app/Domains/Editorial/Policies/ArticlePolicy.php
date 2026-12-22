<?php

namespace App\Domains\Editorial\Policies;

use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Enums\AdminPermission;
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

    public function updateDirectly(User $user, Article $article): bool
    {
        return in_array($article->status, [
            ArticleStatus::Scheduled,
            ArticleStatus::Published,
            ArticleStatus::Archived,
        ], true);
    }

    public function correct(User $user, Article $article): bool
    {
        return $article->status === ArticleStatus::Published
            || ($article->status === ArticleStatus::Archived && $article->go_live_at !== null);
    }

    public function delete(User $user, Article $article): bool
    {
        return $user->hasPermission(AdminPermission::ArticlesDelete);
    }
}
