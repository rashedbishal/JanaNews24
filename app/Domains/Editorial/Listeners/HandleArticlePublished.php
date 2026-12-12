<?php

namespace App\Domains\Editorial\Listeners;

use App\Domains\Editorial\Events\ArticlePublished;
use App\Domains\Editorial\Jobs\RefreshArticleSitemap;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Notifications\ArticleWorkflowNotification;
use Illuminate\Support\Facades\Cache;

class HandleArticlePublished
{
    public function handle(ArticlePublished $event): void
    {
        $article = Article::query()->with('categories:id')->findOrFail($event->articleId);
        Cache::forget("article:{$event->articleId}");
        Cache::forget('homepage:main');
        Cache::forget('nav:main');

        foreach ($article->categories as $category) {
            Cache::forget("category:{$category->getKey()}");
        }

        $article->author?->notify(new ArticleWorkflowNotification([
            'action' => 'published',
            'article_id' => $event->articleId,
            'revision_id' => $event->revisionId,
            'actor_id' => $event->actorId,
        ]));

        RefreshArticleSitemap::dispatch($event->articleId);
    }
}
