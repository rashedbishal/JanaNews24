<?php

namespace App\Domains\Editorial\Services;

use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Exceptions\ArticleStateException;
use App\Domains\Editorial\Models\Article;

class ArticleStateMachine
{
    public function assertCanUpdateDirectly(Article $article): void
    {
        if (! in_array($article->status, [
            ArticleStatus::Scheduled,
            ArticleStatus::Published,
        ], true)) {
            throw ArticleStateException::invalidTransition('update', $article->status->value);
        }
    }

    public function assertCanPostArchived(Article $article, ArticleStatus $target): void
    {
        if (
            $article->status !== ArticleStatus::Archived
            || ! in_array($target, [ArticleStatus::Published, ArticleStatus::Scheduled], true)
        ) {
            throw ArticleStateException::invalidTransition('post', $article->status->value);
        }
    }

    public function assertCanPublishNow(Article $article): void
    {
        if ($article->status !== ArticleStatus::Scheduled) {
            throw ArticleStateException::invalidTransition('publish', $article->status->value);
        }
    }

    public function assertCanArchive(Article $article): void
    {
        if (! in_array($article->status, [ArticleStatus::Published, ArticleStatus::Scheduled], true)) {
            throw ArticleStateException::invalidTransition('archive', $article->status->value);
        }
    }
}
