<?php

namespace App\Domains\Editorial\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Models\ArticleRevision;
use App\Domains\Editorial\Models\Correction;
use App\Domains\Editorial\Services\PublicArticleCache;
use App\Domains\Identity\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

class CreateCorrection
{
    public function __construct(
        private readonly AuditLogger $auditLogger,
        private readonly PublicArticleCache $publicArticleCache,
    ) {}

    /**
     * @param  array{correction_note: string, previous_text?: ?string, corrected_text?: ?string, is_public: bool, revision_id?: ?int}  $data
     */
    public function handle(Article $article, User $actor, array $data): Correction
    {
        $correction = DB::transaction(function () use ($article, $actor, $data): Correction {
            $lockedArticle = Article::query()->whereKey($article->getKey())->lockForUpdate()->firstOrFail();
            Gate::forUser($actor)->authorize('correct', $lockedArticle);

            $revisionId = $data['revision_id'] ?? $lockedArticle->published_version_id;
            if ($revisionId !== null && ! ArticleRevision::query()
                ->whereKey($revisionId)
                ->where('article_id', $lockedArticle->getKey())
                ->exists()) {
                throw ValidationException::withMessages([
                    'revision_id' => 'নির্বাচিত সংস্করণটি এই সংবাদের নয়।',
                ]);
            }

            $correction = Correction::query()->create([
                'article_id' => $lockedArticle->getKey(),
                'revision_id' => $revisionId,
                'corrected_by' => $actor->getKey(),
                'correction_note' => $data['correction_note'],
                'previous_text' => $data['previous_text'] ?? null,
                'corrected_text' => $data['corrected_text'] ?? null,
                'is_public' => $data['is_public'],
                'created_at' => now(),
            ]);

            $this->auditLogger->log('article.correction_created', $lockedArticle, null, [
                'correction_id' => $correction->getKey(),
                'revision_id' => $revisionId,
                'is_public' => $correction->is_public,
            ]);

            return $correction;
        });

        if ($correction->is_public) {
            $this->publicArticleCache->forgetArticle((int) $article->getKey());
        }

        return $correction;
    }
}
