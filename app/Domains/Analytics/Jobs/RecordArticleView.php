<?php

namespace App\Domains\Analytics\Jobs;

use App\Domains\Analytics\Models\ArticleView;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Queue\Queueable;

class RecordArticleView implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public readonly int $articleId,
        public readonly string $visitorHash,
        public readonly string $deviceType,
        public readonly ?string $referrerDomain,
        public readonly string $viewedAt,
    ) {}

    public function handle(): void
    {
        $alreadyRecorded = ArticleView::query()
            ->where('article_id', $this->articleId)
            ->where('visitor_hash', $this->visitorHash)
            ->where('viewed_at', '>=', now('UTC')->subMinutes(
                max(1, (int) config('analytics.dedupe_minutes', 30)),
            ))
            ->exists();

        if ($alreadyRecorded) {
            return;
        }

        ArticleView::query()->create([
            'article_id' => $this->articleId,
            'visitor_hash' => $this->visitorHash,
            'device_type' => $this->deviceType,
            'referrer_domain' => $this->referrerDomain,
            'viewed_at' => $this->viewedAt,
        ]);
    }
}
