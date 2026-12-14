<?php

namespace App\Domains\Editorial\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Events\ArticlePublished;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Models\ArticleSlugHistory;
use App\Domains\Editorial\Services\ArticlePublicationDates;
use App\Domains\Editorial\Services\ArticleStateMachine;
use App\Domains\Editorial\Services\SaveArticleData;
use App\Domains\Identity\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

class PostArchivedArticle
{
    public function __construct(
        private readonly SaveArticleData $articleData,
        private readonly ArticlePublicationDates $publicationDates,
        private readonly ArticleStateMachine $stateMachine,
        private readonly AuditLogger $auditLogger,
    ) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public function handle(Article $article, User $actor, array $data): Article
    {
        return DB::transaction(function () use ($article, $actor, $data): Article {
            $lockedArticle = Article::query()
                ->whereKey($article->getKey())
                ->lockForUpdate()
                ->firstOrFail();
            $status = is_string($data['status'] ?? null)
                ? ArticleStatus::tryFrom($data['status'])
                : null;

            if (! in_array($status, [ArticleStatus::Published, ArticleStatus::Scheduled], true)) {
                throw ValidationException::withMessages([
                    'status' => 'সংবাদটি এখনই প্রকাশ করুন অথবা প্রকাশের সময় নির্ধারণ করুন।',
                ]);
            }

            $this->stateMachine->assertCanPostArchived($lockedArticle, $status);
            Gate::forUser($actor)->authorize('updateDirectly', $lockedArticle);
            $prepared = $this->articleData->prepare($data);
            if (blank($prepared['slug'])) {
                throw ValidationException::withMessages([
                    'slug' => 'প্রকাশের আগে একটি স্লাগ নির্ধারণ করুন।',
                ]);
            }
            $this->articleData->assertUniqueSlug($prepared['slug'], $lockedArticle);

            $oldSlug = $lockedArticle->slug;
            $wasEverPublic = $lockedArticle->go_live_at !== null;
            $oldValues = [
                'title' => $lockedArticle->title,
                'slug' => $oldSlug,
                'status' => ArticleStatus::Archived->value,
            ];
            $contentChanged = $this->articleData->hasChanges($lockedArticle, $prepared, $data);
            $dates = $this->publicationDates->resolve($status, $data, $lockedArticle);
            $lockedArticle->status = $status;
            $lockedArticle->fill($dates);
            if ($wasEverPublic && $contentChanged) {
                $lockedArticle->content_updated_at = now();
            }
            $this->articleData->save($lockedArticle, $prepared, $data);

            if ($oldSlug !== null && $oldSlug !== $lockedArticle->slug && $wasEverPublic) {
                ArticleSlugHistory::query()->create([
                    'article_id' => $lockedArticle->getKey(),
                    'old_slug' => $oldSlug,
                    'new_slug' => $lockedArticle->slug,
                    'changed_by' => $actor->getKey(),
                    'created_at' => now(),
                ]);
            }

            $this->auditLogger->log('article.reposted', $lockedArticle, $oldValues, [
                'title' => $lockedArticle->title,
                'slug' => $lockedArticle->slug,
                'status' => $status->value,
                'published_at' => $lockedArticle->published_at?->toIso8601String(),
                'go_live_at' => $lockedArticle->go_live_at?->toIso8601String(),
                'content_changed' => $contentChanged,
            ]);

            if ($status === ArticleStatus::Published) {
                DB::afterCommit(static function () use ($lockedArticle, $actor): void {
                    ArticlePublished::dispatch(
                        (int) $lockedArticle->getKey(),
                        (int) $actor->getKey(),
                    );
                });
            }

            return $lockedArticle->refresh();
        });
    }
}
