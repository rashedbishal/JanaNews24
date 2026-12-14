<?php

namespace App\Domains\Editorial\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Events\ArticlePublished;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Services\ArticlePublicationDates;
use App\Domains\Editorial\Services\SaveArticleData;
use App\Domains\Identity\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

class PostArticle
{
    public function __construct(
        private readonly SaveArticleData $articleData,
        private readonly ArticlePublicationDates $publicationDates,
        private readonly AuditLogger $auditLogger,
    ) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public function handle(User $actor, array $data): Article
    {
        return DB::transaction(function () use ($actor, $data): Article {
            Gate::forUser($actor)->authorize('create', Article::class);
            $status = is_string($data['status'] ?? null)
                ? ArticleStatus::tryFrom($data['status'])
                : null;

            if (! in_array($status, [ArticleStatus::Published, ArticleStatus::Scheduled], true)) {
                throw ValidationException::withMessages([
                    'status' => 'সংবাদটি এখনই প্রকাশ করুন অথবা প্রকাশের সময় নির্ধারণ করুন।',
                ]);
            }

            $prepared = $this->articleData->prepare($data);
            if (blank($prepared['slug'])) {
                throw ValidationException::withMessages([
                    'slug' => 'প্রকাশের আগে একটি স্লাগ নির্ধারণ করুন।',
                ]);
            }
            $this->articleData->assertUniqueSlug($prepared['slug']);

            $dates = $this->publicationDates->resolve($status, $data);
            $article = new Article([
                'author_id' => $actor->getKey(),
                'status' => $status,
                'published_at' => $dates['published_at'],
                'go_live_at' => $dates['go_live_at'],
            ]);
            $this->articleData->save($article, $prepared, $data);

            $this->auditLogger->log('article.posted', $article, null, [
                'title' => $article->title,
                'slug' => $article->slug,
                'status' => $status->value,
                'published_at' => $article->published_at?->toIso8601String(),
                'go_live_at' => $article->go_live_at?->toIso8601String(),
            ]);

            if ($status === ArticleStatus::Published) {
                DB::afterCommit(static function () use ($article, $actor): void {
                    ArticlePublished::dispatch(
                        (int) $article->getKey(),
                        (int) $actor->getKey(),
                    );
                });
            }

            return $article->refresh();
        });
    }
}
