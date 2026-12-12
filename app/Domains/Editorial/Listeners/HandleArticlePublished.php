<?php

namespace App\Domains\Editorial\Listeners;

use App\Domains\Editorial\Events\ArticlePublished;
use App\Domains\Editorial\Jobs\RefreshArticleSitemap;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Services\PublicArticleCache;
use App\Domains\Notifications\ArticlePublished as ArticlePublishedNotification;

class HandleArticlePublished
{
    public function __construct(private readonly PublicArticleCache $publicArticleCache) {}

    public function handle(ArticlePublished $event): void
    {
        $article = Article::query()->with('categories:id')->findOrFail($event->articleId);
        $this->publicArticleCache->forgetArticle($event->articleId);
        $this->publicArticleCache->invalidateLists();
        cache()->forget('homepage:main');
        cache()->forget('nav:main');

        foreach ($article->categories as $category) {
            cache()->forget("category:{$category->getKey()}");
        }

        $article->author?->notify(new ArticlePublishedNotification([
            'article_id' => $event->articleId,
            'revision_id' => $event->revisionId,
            'actor_id' => $event->actorId,
            'article_title' => $article->title,
        ]));

        RefreshArticleSitemap::dispatch($event->articleId);
    }
}
