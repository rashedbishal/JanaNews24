<?php

namespace App\Domains\Editorial\Actions;

use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Enums\RevisionStatus;
use App\Domains\Editorial\Exceptions\ArticleWorkflowException;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Models\ArticleRevision;
use App\Domains\Editorial\Models\ArticleWorkflow;
use App\Domains\Identity\Models\User;
use Carbon\CarbonImmutable;
use Carbon\Exceptions\InvalidFormatException;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

class ScheduleRevision
{
    public function handle(Article $article, User $actor, string $scheduledAtDhaka): Article
    {
        return DB::transaction(function () use ($article, $actor, $scheduledAtDhaka): Article {
            $lockedArticle = Article::query()->whereKey($article->getKey())->lockForUpdate()->firstOrFail();
            Gate::forUser($actor)->authorize('articles.publish');

            try {
                $scheduledAt = CarbonImmutable::createFromFormat(
                    '!Y-m-d\TH:i',
                    $scheduledAtDhaka,
                    'Asia/Dhaka',
                );
            } catch (InvalidFormatException) {
                throw ValidationException::withMessages([
                    'scheduled_at' => 'প্রকাশের সঠিক ভবিষ্যৎ সময় নির্ধারণ করুন।',
                ]);
            }

            if ($scheduledAt === null || $scheduledAt->utc()->lessThanOrEqualTo(now())) {
                throw ValidationException::withMessages([
                    'scheduled_at' => 'প্রকাশের সময় অবশ্যই ভবিষ্যতের হতে হবে।',
                ]);
            }
            $scheduledAt = $scheduledAt->utc();

            $revision = $this->pendingApprovedRevision($lockedArticle);
            $from = $lockedArticle->status->value;
            $revision->scheduled_at = $scheduledAt;
            $revision->save();
            $lockedArticle->scheduled_at = $scheduledAt;
            if ($lockedArticle->published_version_id === null) {
                $lockedArticle->status = ArticleStatus::Scheduled;
            }
            $lockedArticle->save();

            ArticleWorkflow::query()->create([
                'article_id' => $lockedArticle->getKey(),
                'revision_id' => $revision->getKey(),
                'actor_id' => $actor->getKey(),
                'from_status' => $from,
                'to_status' => $lockedArticle->status->value,
                'action' => 'schedule',
                'created_at' => now(),
            ]);

            return $lockedArticle->refresh();
        });
    }

    private function pendingApprovedRevision(Article $article): ArticleRevision
    {
        $revision = ArticleRevision::query()
            ->whereKey($article->pending_revision_id)
            ->where('article_id', $article->getKey())
            ->lockForUpdate()
            ->first();

        if (
            ! $revision instanceof ArticleRevision
            || $revision->status !== RevisionStatus::Approved
            || ! in_array($article->status, [
                ArticleStatus::Approved,
                ArticleStatus::Published,
                ArticleStatus::Scheduled,
            ], true)
        ) {
            throw ArticleWorkflowException::invalidRevision('সময় নির্ধারণের জন্য অনুমোদিত অপেক্ষমাণ সংস্করণটি পাওয়া যায়নি।');
        }

        return $revision;
    }
}
