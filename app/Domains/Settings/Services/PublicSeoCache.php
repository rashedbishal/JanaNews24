<?php

namespace App\Domains\Settings\Services;

use Closure;
use Illuminate\Support\Facades\Cache;

class PublicSeoCache
{
    /**
     * @template TValue
     *
     * @param  Closure(): TValue  $callback
     * @return TValue
     */
    public function remember(string $key, Closure $callback): mixed
    {
        $version = (int) Cache::get('public:seo-cache-version', 0);

        return Cache::remember(
            "public:seo:v{$version}:{$key}",
            now()->addMinutes(30),
            $callback,
        );
    }

    public function invalidate(): void
    {
        Cache::add('public:seo-cache-version', 0);
        Cache::increment('public:seo-cache-version');
    }
}
