<?php

namespace App\Domains\Editorial\Services;

use Closure;
use Illuminate\Support\Facades\Cache;

class PublicArticleCache
{
    private const LIST_VERSION_KEY = 'public:article-list-version';

    public function articleKey(int $articleId): string
    {
        return "article:{$articleId}";
    }

    /**
     * @template TValue
     *
     * @param  Closure(): TValue  $callback
     * @return TValue
     */
    public function rememberList(string $scope, int $page, Closure $callback): mixed
    {
        $version = (int) Cache::get(self::LIST_VERSION_KEY, 0);

        return Cache::remember(
            "public:articles:v{$version}:{$scope}:page:{$page}",
            now()->addSeconds(60),
            $callback,
        );
    }

    public function forgetArticle(int $articleId): void
    {
        Cache::forget($this->articleKey($articleId));
    }

    public function invalidateLists(): void
    {
        Cache::add(self::LIST_VERSION_KEY, 0);
        Cache::increment(self::LIST_VERSION_KEY);
    }
}
