<?php

namespace App\Domains\Editorial\Services;

use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Exceptions\ArticleWorkflowException;
use App\Domains\Editorial\Models\Article;

class ArticleStateMachine
{
    /**
     * @var array<string, list<ArticleStatus>>
     */
    private const ALLOWED_FROM = [
        'submit' => [ArticleStatus::Draft, ArticleStatus::RevisionRequested, ArticleStatus::Published],
        'withdraw' => [ArticleStatus::PendingReview, ArticleStatus::Published],
        'claim' => [ArticleStatus::PendingReview, ArticleStatus::Published],
        'release' => [ArticleStatus::InReview, ArticleStatus::Published],
        'reassign' => [ArticleStatus::InReview, ArticleStatus::Published],
        'request_revision' => [ArticleStatus::InReview, ArticleStatus::Published],
        'approve' => [ArticleStatus::InReview, ArticleStatus::Published],
        'reject' => [ArticleStatus::InReview, ArticleStatus::Published],
        'reopen' => [ArticleStatus::Rejected],
    ];

    public function assertCan(Article $article, string $action): void
    {
        $allowedStatuses = self::ALLOWED_FROM[$action] ?? [];

        if (! in_array($article->status, $allowedStatuses, true)) {
            throw ArticleWorkflowException::invalidTransition($action, $article->status->value);
        }

        if (
            $article->status === ArticleStatus::Published
            && $article->published_version_id === null
        ) {
            throw ArticleWorkflowException::invalidTransition($action, $article->status->value);
        }
    }
}
