<?php

namespace App\Domains\Editorial\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\BreakingNews\Services\BreakingNewsBuilder;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Exceptions\ArticleStateException;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Services\PublicArticleCache;
use App\Domains\Homepage\Services\HomepageBuilder;
use App\Domains\Identity\Models\User;
use App\Domains\Settings\Services\PublicSeoCache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class DeleteArticle
{
    public function __construct(
        private readonly AuditLogger $auditLogger,
        private readonly PublicArticleCache $publicArticleCache,
        private readonly HomepageBuilder $homepageBuilder,
        private readonly BreakingNewsBuilder $breakingNewsBuilder,
        private readonly PublicSeoCache $publicSeoCache,
    ) {}

    public function handle(Article $article, User $actor): Article
    {
        $deleted = DB::transaction(function () use ($article, $actor): Article {
            $lockedArticle = Article::query()
                ->whereKey($article->getKey())
                ->lockForUpdate()
                ->firstOrFail();
            Gate::forUser($actor)->authorize('delete', $lockedArticle);

            if ($lockedArticle->status !== ArticleStatus::Archived) {
                throw ArticleStateException::archiveBeforeDelete();
            }

            $oldValues = [
                'id' => (int) $lockedArticle->getKey(),
                'title' => $lockedArticle->title,
                'slug' => $lockedArticle->slug,
                'status' => $lockedArticle->status->value,
            ];
            $lockedArticle->delete();

            $this->auditLogger->log('article.deleted', $lockedArticle, $oldValues, [
                'deleted' => true,
            ]);

            return $lockedArticle;
        });

        $this->invalidatePublicContent((int) $deleted->getKey());

        return $deleted;
    }

    private function invalidatePublicContent(int $articleId): void
    {
        $this->publicArticleCache->forgetArticle($articleId);
        $this->publicArticleCache->invalidateLists();
        $this->homepageBuilder->invalidate();
        $this->breakingNewsBuilder->invalidate();
        $this->publicSeoCache->invalidate();
    }
}
