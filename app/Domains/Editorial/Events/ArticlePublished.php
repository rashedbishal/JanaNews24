<?php

namespace App\Domains\Editorial\Events;

use Illuminate\Foundation\Events\Dispatchable;

class ArticlePublished
{
    use Dispatchable;

    public function __construct(
        public readonly int $articleId,
        public readonly int $revisionId,
        public readonly ?int $actorId,
    ) {}
}
