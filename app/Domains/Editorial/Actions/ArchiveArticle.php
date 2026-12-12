<?php

namespace App\Domains\Editorial\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\BreakingNews\Services\BreakingNewsBuilder;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Exceptions\ArticleWorkflowException;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Models\ArticleWorkflow;
use App\Domains\Editorial\Services\PublicArticleCache;
use App\Domains\Homepage\Services\HomepageBuilder;
use App\Domains\Identity\Models\User;
use App\Domains\Settings\Services\PublicSeoCache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class ArchiveArticle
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
        $archived = DB::transaction(function () use ($article, $actor): Article {
            $lockedArticle = Article::query()->whereKey($article->getKey())->lockForUpdate()->firstOrFail();
            Gate::forUser($actor)->authorize('articles.archive');

            if (! in_array($lockedArticle->status, [
                ArticleStatus::Published,
                ArticleStatus::Draft,
                ArticleStatus::Rejected,
            ], true)) {
                throw ArticleWorkflowException::invalidTransition('archive', $lockedArticle->status->value);
            }

            $from = $lockedArticle->status->value;
            if ($lockedArticle->pending_revision_id !== null) {
                $scheduledRevision = $lockedArticle->pendingRevision;
                if ($scheduledRevision !== null) {
                    $scheduledRevision->scheduled_at = null;
                    $scheduledRevision->save();
                }
            }
            $lockedArticle->status = ArticleStatus::Archived;
            $lockedArticle->scheduled_at = null;
            $lockedArticle->assigned_editor_id = null;
            $lockedArticle->claimed_at = null;
            $lockedArticle->review_deadline_at = null;
            $lockedArticle->save();
            $lockedArticle->homepageItems()->delete();
            $lockedArticle->breakingNews()->update(['is_active' => false]);

            ArticleWorkflow::query()->create([
                'article_id' => $lockedArticle->getKey(),
                'revision_id' => $lockedArticle->published_version_id,
                'actor_id' => $actor->getKey(),
                'from_status' => $from,
                'to_status' => ArticleStatus::Archived->value,
                'action' => 'archive',
                'created_at' => now(),
            ]);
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
