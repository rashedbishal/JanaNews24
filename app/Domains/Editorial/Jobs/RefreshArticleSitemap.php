<?php

namespace App\Domains\Editorial\Jobs;

use App\Domains\Settings\Services\PublicSeoCache;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

class RefreshArticleSitemap implements ShouldQueue
{
    use Queueable;

    public function __construct(public readonly int $articleId) {}

    public function handle(PublicSeoCache $cache): void
    {
        $cache->invalidate();
    }
}
