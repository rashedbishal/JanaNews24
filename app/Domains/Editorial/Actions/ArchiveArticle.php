<?php

namespace App\Domains\Editorial\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\BreakingNews\Services\BreakingNewsBuilder;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Services\ArticleStateMachine;
use App\Domains\Editorial\Services\PublicArticleCache;
use App\Domains\Homepage\Services\HomepageBuilder;
use App\Domains\Identity\Models\User;
use App\Domains\Settings\Services\PublicSeoCache;
use Illuminate\Support\Facades\DB;

class ArchiveArticle
{
    public function __construct(
        private readonly AuditLogger $auditLogger,
        private readonly ArticleStateMachine $stateMachine,
        private readonly PublicArticleCache $publicArticleCache,
        private readonly HomepageBuilder $homepageBuilder,
        private readonly BreakingNewsBuilder $breakingNewsBuilder,
        private readonly PublicSeoCache $publicSeoCache,
    ) {}

    public function handle(Article $article, User $actor): Article
    {
        $archived = DB::transaction(function () use ($article): Article {
            $lockedArticle = Article::query()->whereKey($article->getKey())->lockForUpdate()->firstOrFail();
            $this->stateMachine->assertCanArchive($lockedArticle);
            $from = $lockedArticle->status->value;
            $lockedArticle->status = ArticleStatus::Archived;
            $lockedArticle->save();
            $lockedArticle->homepageItems()->delete();
            $lockedArticle->breakingNews()->update(['is_active' => false]);

            $this->auditLogger->log('article.archived', $lockedArticle, [
                'status' => $from,
            ], [
                'status' => ArticleStatus::Archived->value,
            ]);

            return $lockedArticle->refresh();
        });

        $this->publicArticleCache->forgetArticle((int) $archived->getKey());
        $this->publicArticleCache->invalidateLists();
        $this->homepageBuilder->invalidate();
        $this->breakingNewsBuilder->invalidate();
        $this->publicSeoCache->invalidate();

        return $archived;
    }
}
