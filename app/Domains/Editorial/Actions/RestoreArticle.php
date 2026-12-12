<?php

namespace App\Domains\Editorial\Actions;

use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Models\User;

class RestoreArticle
{
    public function __construct(private readonly PublishRevision $publishRevision) {}

    public function handle(Article $article, User $actor): Article
    {
        return $this->publishRevision->restoreArchived($article, $actor);
    }
}
