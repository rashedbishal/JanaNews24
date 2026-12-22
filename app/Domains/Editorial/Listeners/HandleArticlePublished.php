<?php

namespace App\Domains\Editorial\Listeners;

use App\Domains\BreakingNews\Services\BreakingNewsBuilder;
use App\Domains\Editorial\Events\ArticlePublished;
use App\Domains\Editorial\Jobs\RefreshArticleSitemap;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Services\PublicArticleCache;
use App\Domains\Homepage\Services\HomepageBuilder;
use App\Domains\Taxonomy\Services\NavigationBuilder;

class HandleArticlePublished
{
    public function __construct(
        private readonly PublicArticleCache $publicArticleCache,
        private readonly HomepageBuilder $homepageBuilder,
        private readonly BreakingNewsBuilder $breakingNewsBuilder,
    ) {}

    public function handle(ArticlePublished $event): void
    {
        $article = Article::query()->with('categories:id')->findOrFail($event->articleId);
        $this->publicArticleCache->forgetArticle($event->articleId);
        $this->publicArticleCache->invalidateLists();
        $this->homepageBuilder->invalidate();
        $this->breakingNewsBuilder->invalidate();
        cache()->forget(NavigationBuilder::CACHE_KEY);

        foreach ($article->categories as $category) {
            cache()->forget("category:{$category->getKey()}");
        }

        RefreshArticleSitemap::dispatch($event->articleId);
    }
}
