<?php

namespace App\Domains\Editorial\Actions;

use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Enums\RevisionStatus;
use App\Domains\Editorial\Exceptions\ArticleWorkflowException;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Models\ArticleRevision;
use App\Domains\Identity\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

class StartPublishedEdit
{
    public function __construct(private readonly CloneRevisionAsDraft $cloneRevisionAsDraft) {}

    public function handle(Article $article, User $actor): ArticleRevision
    {
        return DB::transaction(function () use ($article, $actor): ArticleRevision {
            $lockedArticle = Article::query()
                ->whereKey($article->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            Gate::forUser($actor)->authorize('startPublishedEdit', $lockedArticle);

            if ($lockedArticle->status !== ArticleStatus::Published || $lockedArticle->published_version_id === null) {
                throw ArticleWorkflowException::invalidTransition('start_published_edit', $lockedArticle->status->value);
            }

            if ($lockedArticle->pending_revision_id !== null) {
                throw ValidationException::withMessages([
                    'article' => 'এই সংবাদে একটি সংস্করণ পর্যালোচনাধীন। সেটি শেষ হওয়ার পর নতুন সম্পাদনা শুরু করুন।',
                ]);
            }

            $existingDraft = ArticleRevision::query()
                ->where('article_id', $lockedArticle->getKey())
                ->where('status', RevisionStatus::Draft->value)
                ->lockForUpdate()
                ->first();

            if ($existingDraft instanceof ArticleRevision) {
                $lockedArticle->current_version_id = $existingDraft->getKey();
                $lockedArticle->save();

                return $existingDraft;
            }

            $publishedRevision = ArticleRevision::query()
                ->whereKey($lockedArticle->published_version_id)
                ->where('article_id', $lockedArticle->getKey())
                ->where('status', RevisionStatus::Published->value)
                ->lockForUpdate()
                ->first();

            if (! $publishedRevision instanceof ArticleRevision) {
                throw ArticleWorkflowException::invalidRevision('সম্পাদনার জন্য প্রকাশিত সংস্করণটি পাওয়া যায়নি।');
            }

            $draft = $this->cloneRevisionAsDraft->handle($publishedRevision, $actor);
            $lockedArticle->current_version_id = $draft->getKey();
            $lockedArticle->save();

            return $draft;
        });
    }
}
