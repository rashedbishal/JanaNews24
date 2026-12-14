<?php

namespace App\Domains\Editorial\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Events\ArticlePublished;
use App\Domains\Editorial\Exceptions\ArticleStateException;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Models\ArticleSlugHistory;
use App\Domains\Editorial\Services\ArticlePublicationDates;
use App\Domains\Editorial\Services\ArticleStateMachine;
use App\Domains\Editorial\Services\SaveArticleData;
use App\Domains\Identity\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

class UpdateArticle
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
            $this->stateMachine->assertCanUpdateDirectly($lockedArticle);
            Gate::forUser($actor)->authorize('updateDirectly', $lockedArticle);
            if (($data['status'] ?? null) !== $lockedArticle->status->value) {
                throw ArticleStateException::invalidTransition('update', $lockedArticle->status->value);
            }

            $prepared = $this->articleData->prepare($data);
            if (blank($prepared['slug'])) {
                throw ValidationException::withMessages([
                    'slug' => 'প্রকাশের আগে একটি স্লাগ নির্ধারণ করুন।',
                ]);
            }
            $this->articleData->assertUniqueSlug($prepared['slug'], $lockedArticle);

            $oldSlug = $lockedArticle->slug;
            $oldStatus = $lockedArticle->status;
            $oldValues = [
                'title' => $lockedArticle->title,
                'slug' => $lockedArticle->slug,
                'status' => $oldStatus->value,
                'published_at' => $lockedArticle->published_at?->toIso8601String(),
            ];
            $contentChanged = $this->articleData->hasChanges($lockedArticle, $prepared, $data);
            $publicDateChanged = false;

            if ($oldStatus === ArticleStatus::Scheduled) {
                $dates = $this->publicationDates->resolve($oldStatus, $data, $lockedArticle);
                $lockedArticle->fill($dates);
            }

            if ($oldStatus === ArticleStatus::Published && filled($data['published_at'] ?? null)) {
                $dates = $this->publicationDates->resolve($oldStatus, $data, $lockedArticle);
                if (
                    $lockedArticle->go_live_at !== null
                    && $dates['published_at']->greaterThan($lockedArticle->go_live_at)
                ) {
                    throw ValidationException::withMessages([
                        'published_at' => 'প্রকাশের তারিখ ও সময়, লাইভ হওয়ার সময়ের পরে হতে পারবে না।',
                    ]);
                }

                $publicDateChanged = ! $lockedArticle->published_at?->equalTo($dates['published_at']);
                $lockedArticle->published_at = $dates['published_at'];
            }

            if ($oldStatus === ArticleStatus::Published && $contentChanged) {
                $lockedArticle->content_updated_at = now();
            }

            $this->articleData->save($lockedArticle, $prepared, $data);

            if (
                $oldSlug !== null
                && $oldSlug !== $lockedArticle->slug
                && $oldStatus === ArticleStatus::Published
            ) {
                ArticleSlugHistory::query()->create([
                    'article_id' => $lockedArticle->getKey(),
                    'old_slug' => $oldSlug,
                    'new_slug' => $lockedArticle->slug,
                    'changed_by' => $actor->getKey(),
                    'created_at' => now(),
                ]);
            }

            $this->auditLogger->log('article.updated', $lockedArticle, $oldValues, [
                'title' => $lockedArticle->title,
                'slug' => $lockedArticle->slug,
                'status' => $lockedArticle->status->value,
                'content_changed' => $contentChanged,
                'public_date_changed' => $publicDateChanged,
                'published_at' => $lockedArticle->published_at?->toIso8601String(),
            ]);

            if ($oldStatus === ArticleStatus::Published && ($contentChanged || $publicDateChanged)) {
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
