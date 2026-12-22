<?php

namespace App\Domains\Editorial\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\BreakingNews\Services\BreakingNewsBuilder;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Services\PublicArticleCache;
use App\Domains\Homepage\Services\HomepageBuilder;
use App\Domains\Identity\Models\User;
use App\Domains\Settings\Services\PublicSeoCache;
use Illuminate\Database\Eloquent\ModelNotFoundException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class RestoreDeletedArticle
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
        $restored = DB::transaction(function () use ($article, $actor): Article {
            $lockedArticle = Article::withTrashed()
                ->whereKey($article->getKey())
                ->lockForUpdate()
                ->firstOrFail();
            Gate::forUser($actor)->authorize('delete', $lockedArticle);

            if (! $lockedArticle->trashed()) {
                throw (new ModelNotFoundException)->setModel(Article::class, [$lockedArticle->getKey()]);
            }

            $oldValues = [
                'id' => (int) $lockedArticle->getKey(),
                'title' => $lockedArticle->title,
                'slug' => $lockedArticle->slug,
                'status' => $lockedArticle->status->value,
                'deleted_at' => $lockedArticle->deleted_at?->toIso8601String(),
            ];
            $lockedArticle->status = ArticleStatus::Archived;
            $lockedArticle->restore();

            $this->auditLogger->log('article.restored', $lockedArticle, $oldValues, [
                'title' => $lockedArticle->title,
                'slug' => $lockedArticle->slug,
                'status' => ArticleStatus::Archived->value,
                'deleted_at' => null,
            ]);

            return $lockedArticle;
        });

        $this->publicArticleCache->forgetArticle((int) $restored->getKey());
        $this->publicArticleCache->invalidateLists();
        $this->homepageBuilder->invalidate();
        $this->breakingNewsBuilder->invalidate();
        $this->publicSeoCache->invalidate();

        return $restored;
    }
}
