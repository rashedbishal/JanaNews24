<?php

namespace App\Domains\Editorial\Actions;

use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Enums\RevisionStatus;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Notifications\ArticleWorkflowNotification;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Notification;
use Throwable;

class PublishDueArticles
{
    public function __construct(private readonly PublishRevision $publishRevision) {}

    public function handle(): int
    {
        return DB::transaction(function (): int {
            $articles = Article::query()
                ->whereIn('status', [ArticleStatus::Scheduled->value, ArticleStatus::Published->value])
                ->whereHas('pendingRevision', static fn ($query) => $query
                    ->where('status', RevisionStatus::Approved->value)
                    ->whereNotNull('scheduled_at')
                    ->where('scheduled_at', '<=', now()))
                ->orderBy('scheduled_at')
                ->limit(50)
                ->lock('for update skip locked')
                ->get();
            $publishedCount = 0;

            foreach ($articles as $article) {
                $revision = $article->pendingRevision;
                try {
                    $this->publishRevision->handle($article, (int) $article->pending_revision_id);
                    $publishedCount++;
                } catch (Throwable $exception) {
                    Log::error('Scheduled article publication failed.', [
                        'article_id' => $article->getKey(),
                        'revision_id' => $article->pending_revision_id,
                        'exception' => $exception,
                    ]);

                    $editor = $revision?->editor;
                    if ($editor !== null && $editor->is_active) {
                        try {
                            Notification::send($editor, new ArticleWorkflowNotification([
                                'action' => 'scheduled_publish_failed',
                                'article_id' => (int) $article->getKey(),
                                'revision_id' => (int) $article->pending_revision_id,
                                'message' => 'নির্ধারিত সময়ে সংবাদটি প্রকাশ করা যায়নি। পুনরায় চেষ্টা করুন।',
                            ]));
                        } catch (Throwable $notificationException) {
                            Log::error('Could not notify the scheduling editor about a failed publish.', [
                                'article_id' => $article->getKey(),
                                'revision_id' => $article->pending_revision_id,
                                'exception' => $notificationException,
                            ]);
                        }
                    }
                }
            }

            return $publishedCount;
        });
    }
}
