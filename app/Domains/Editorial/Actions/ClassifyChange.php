<?php

namespace App\Domains\Editorial\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Enums\ChangeType;
use App\Domains\Editorial\Enums\RevisionStatus;
use App\Domains\Editorial\Exceptions\ArticleWorkflowException;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Models\ArticleRevision;
use App\Domains\Editorial\Models\ArticleWorkflow;
use App\Domains\Editorial\Services\ArticleWorkflowNotifier;
use App\Domains\Editorial\Services\DetectMaterialChange;
use App\Domains\Identity\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

class ClassifyChange
{
    public function __construct(
        private readonly DetectMaterialChange $detectMaterialChange,
        private readonly PublishRevision $publishRevision,
        private readonly ArticleWorkflowNotifier $notifier,
        private readonly AuditLogger $auditLogger,
    ) {}

    public function handle(
        Article $article,
        User $actor,
        ChangeType $changeType,
        string $remarks,
    ): Article {
        return DB::transaction(function () use ($article, $actor, $changeType, $remarks): Article {
            $lockedArticle = Article::query()
                ->whereKey($article->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            Gate::forUser($actor)->authorize('classifyPublishedEdit', $lockedArticle);

            if (
                $lockedArticle->status !== ArticleStatus::Published
                || $lockedArticle->pending_revision_id !== null
                || $lockedArticle->published_version_id === null
            ) {
                throw ArticleWorkflowException::invalidTransition('classify_change', $lockedArticle->status->value);
            }

            $draft = ArticleRevision::query()
                ->whereKey($lockedArticle->current_version_id)
                ->where('article_id', $lockedArticle->getKey())
                ->lockForUpdate()
                ->first();
            $published = ArticleRevision::query()
                ->whereKey($lockedArticle->published_version_id)
                ->where('article_id', $lockedArticle->getKey())
                ->lockForUpdate()
                ->first();

            if (
                ! $draft instanceof ArticleRevision
                || $draft->status !== RevisionStatus::Draft
                || ! $published instanceof ArticleRevision
                || $published->status !== RevisionStatus::Published
            ) {
                throw ArticleWorkflowException::invalidRevision('শ্রেণিবিন্যাসের জন্য কার্যকর খসড়া বা প্রকাশিত সংস্করণ পাওয়া যায়নি।');
            }

            $detection = $this->detectMaterialChange->handle($draft, $published);
            $flaggedMaterial = in_array(true, $detection['flags'], true);

            if (
                $changeType === ChangeType::Minor
                && $flaggedMaterial
                && ! $actor->hasPermission('articles.classify_override')
            ) {
                throw ValidationException::withMessages([
                    'change_type' => 'গুরুত্বপূর্ণ পরিবর্তনকে সামান্য হিসেবে শ্রেণিবদ্ধ করার অনুমতি নেই।',
                ]);
            }

            $now = now();
            $draft->fill([
                'change_type' => $changeType,
                'auto_flagged_material' => $flaggedMaterial,
                'flag_reasons' => $detection['flags'],
                'classified_by' => $actor->getKey(),
                'classified_at' => $now,
                'classification_remarks' => $remarks,
            ]);

            if ($changeType === ChangeType::Minor && $actor->hasPermission('articles.edit_published')) {
                $draft->fill([
                    'status' => RevisionStatus::Approved,
                    'approved_by' => $actor->getKey(),
                    'approved_at' => $now,
                ])->save();
                $lockedArticle->pending_revision_id = $draft->getKey();
                $lockedArticle->save();

                return $this->publishRevision->publishMinorEdit(
                    $lockedArticle,
                    (int) $draft->getKey(),
                    $actor,
                    $remarks,
                );
            }

            $draft->fill([
                'status' => RevisionStatus::PendingReview,
                'submitted_at' => $now,
            ])->save();
            $lockedArticle->pending_revision_id = $draft->getKey();
            $lockedArticle->save();

            ArticleWorkflow::query()->create([
                'article_id' => $lockedArticle->getKey(),
                'revision_id' => $draft->getKey(),
                'actor_id' => $actor->getKey(),
                'from_status' => ArticleStatus::Published->value,
                'to_status' => ArticleStatus::Published->value,
                'action' => 'classify_change',
                'remarks' => $remarks,
                'created_at' => $now,
            ]);
            $this->auditLogger->log('article.revision_classified', $lockedArticle, null, [
                'revision_id' => $draft->getKey(),
                'change_type' => $changeType->value,
                'auto_flagged_material' => $flaggedMaterial,
                'flag_reasons' => $detection['flags'],
            ]);
            $this->notifier->afterCommit($lockedArticle, $actor, 'classify_change', (int) $draft->getKey(), $remarks);

            return $lockedArticle->refresh();
        });
    }
}
