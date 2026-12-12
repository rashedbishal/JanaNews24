<?php

namespace App\Domains\Editorial\Actions;

use App\Domains\Contributors\Models\Contributor;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Enums\RevisionStatus;
use App\Domains\Editorial\Exceptions\ArticleWorkflowException;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Models\ArticleRevision;
use App\Domains\Identity\Models\User;
use App\Domains\Taxonomy\Enums\CategoryKind;
use App\Domains\Taxonomy\Models\Category;
use Illuminate\Validation\ValidationException;

class SubmitRevision extends ArticleWorkflowAction
{
    public function handle(Article $article, User $actor): Article
    {
        return $this->run(
            $article,
            $actor,
            'submit',
            'submit',
            null,
            function (Article $lockedArticle): int {
                if ($lockedArticle->pending_revision_id !== null) {
                    throw ArticleWorkflowException::invalidRevision('এই সংবাদে ইতিমধ্যে একটি অপেক্ষমাণ সংস্করণ রয়েছে।');
                }

                $revision = $this->currentDraftRevision($lockedArticle);
                $this->validateRevisionForSubmission($revision);

                $revision->status = RevisionStatus::PendingReview;
                $revision->submitted_at = now();
                $revision->save();

                $lockedArticle->pending_revision_id = $revision->getKey();

                if (! $this->hasPublishedVersion($lockedArticle)) {
                    $lockedArticle->status = ArticleStatus::PendingReview;
                }

                return (int) $revision->getKey();
            },
        );
    }

    private function validateRevisionForSubmission(ArticleRevision $revision): void
    {
        if (blank($revision->slug)) {
            throw ValidationException::withMessages([
                'slug' => 'জমা দেওয়ার আগে সংবাদটির স্লাগ নির্ধারণ করুন।',
            ]);
        }

        $categoryIsActiveEditorial = Category::query()
            ->whereKey($revision->category_id)
            ->where('kind', CategoryKind::Editorial->value)
            ->where('is_active', true)
            ->exists();

        if (! $categoryIsActiveEditorial) {
            throw ValidationException::withMessages([
                'primary_category_id' => 'জমা দেওয়ার জন্য সক্রিয় সম্পাদকীয় বিভাগ নির্বাচন করুন।',
            ]);
        }

        $authorIds = collect($revision->authors_snapshot ?? [])
            ->pluck('contributor_id')
            ->filter(static fn (mixed $id): bool => is_int($id) || ctype_digit((string) $id))
            ->map(static fn (mixed $id): int => (int) $id)
            ->unique()
            ->values()
            ->all();

        if (
            $authorIds === []
            || Contributor::query()
                ->whereIn('id', $authorIds)
                ->where('is_active', true)
                ->count() !== count($authorIds)
        ) {
            throw ValidationException::withMessages([
                'authors' => 'জমা দেওয়ার আগে অন্তত একজন সক্রিয় লেখক যুক্ত করুন।',
            ]);
        }
    }
}
