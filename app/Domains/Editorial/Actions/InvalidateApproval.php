<?php

namespace App\Domains\Editorial\Actions;

use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Enums\RevisionStatus;
use App\Domains\Editorial\Exceptions\ArticleWorkflowException;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Models\ArticleRevision;
use App\Domains\Editorial\Models\ArticleWorkflow;
use App\Domains\Identity\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class InvalidateApproval
{
    public function __construct(private readonly CloneRevisionAsDraft $cloneRevision) {}

    public function handle(Article $article, User $actor): Article
    {
        return DB::transaction(function () use ($article, $actor): Article {
            $lockedArticle = Article::query()->whereKey($article->getKey())->lockForUpdate()->firstOrFail();
            Gate::forUser($actor)->authorize('articles.edit_any');

            if (
                $lockedArticle->published_version_id !== null
                || ! in_array($lockedArticle->status, [ArticleStatus::Approved, ArticleStatus::Scheduled], true)
            ) {
                throw ArticleWorkflowException::invalidTransition('invalidate_approval', $lockedArticle->status->value);
            }

            $revision = ArticleRevision::query()
                ->whereKey($lockedArticle->pending_revision_id)
                ->where('article_id', $lockedArticle->getKey())
                ->lockForUpdate()
                ->first();

            if (! $revision instanceof ArticleRevision || $revision->status !== RevisionStatus::Approved) {
                throw ArticleWorkflowException::invalidRevision('অনুমোদন বাতিলের জন্য অনুমোদিত সংস্করণটি পাওয়া যায়নি।');
            }

            $from = $lockedArticle->status->value;
            $revision->status = RevisionStatus::Superseded;
            $revision->scheduled_at = null;
            $revision->save();
            $draft = $this->cloneRevision->handle($revision, $actor);

            $lockedArticle->status = ArticleStatus::Draft;
            $lockedArticle->current_version_id = $draft->getKey();
            $lockedArticle->pending_revision_id = null;
            $lockedArticle->scheduled_at = null;
            $lockedArticle->approved_by = null;
            $lockedArticle->approved_at = null;
            $lockedArticle->save();

            ArticleWorkflow::query()->create([
                'article_id' => $lockedArticle->getKey(),
                'revision_id' => $revision->getKey(),
                'actor_id' => $actor->getKey(),
                'from_status' => $from,
                'to_status' => ArticleStatus::Draft->value,
                'action' => 'approval_invalidated',
                'created_at' => now(),
            ]);

            return $lockedArticle->refresh();
        });
    }
}
