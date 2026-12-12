<?php

namespace App\Domains\Editorial\Http\Controllers\Admin;

use App\Domains\Editorial\Actions\ArchiveArticle;
use App\Domains\Editorial\Actions\InvalidateApproval;
use App\Domains\Editorial\Actions\PublishRevision;
use App\Domains\Editorial\Actions\RestoreArticle;
use App\Domains\Editorial\Actions\ScheduleRevision;
use App\Domains\Editorial\Actions\UnscheduleRevision;
use App\Domains\Editorial\Http\Requests\Admin\ArticlePublishRequest;
use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Models\User;
use Illuminate\Http\RedirectResponse;

class ArticlePublishController
{
    public function publish(
        ArticlePublishRequest $request,
        Article $article,
        PublishRevision $publishRevision,
    ): RedirectResponse {
        $publishRevision->handle($article, (int) $article->pending_revision_id, $this->actor($request));

        return back()->with('success', 'সংবাদটি প্রকাশিত হয়েছে।');
    }

    public function schedule(
        ArticlePublishRequest $request,
        Article $article,
        ScheduleRevision $scheduleRevision,
    ): RedirectResponse {
        $scheduleRevision->handle($article, $this->actor($request), $request->validated('scheduled_at'));

        return back()->with('success', 'সংবাদটির প্রকাশের সময় নির্ধারিত হয়েছে।');
    }

    public function unschedule(
        ArticlePublishRequest $request,
        Article $article,
        UnscheduleRevision $unscheduleRevision,
    ): RedirectResponse {
        $unscheduleRevision->handle($article, $this->actor($request));

        return back()->with('success', 'প্রকাশের সময়সূচি বাতিল হয়েছে।');
    }

    public function archive(
        ArticlePublishRequest $request,
        Article $article,
        ArchiveArticle $archiveArticle,
    ): RedirectResponse {
        $archiveArticle->handle($article, $this->actor($request));

        return back()->with('success', 'সংবাদটি আর্কাইভ করা হয়েছে।');
    }

    public function restore(
        ArticlePublishRequest $request,
        Article $article,
        RestoreArticle $restoreArticle,
    ): RedirectResponse {
        $restoreArticle->handle($article, $this->actor($request));

        return back()->with('success', 'সংবাদটি পুনরুদ্ধার করা হয়েছে।');
    }

    public function invalidateApproval(
        ArticlePublishRequest $request,
        Article $article,
        InvalidateApproval $invalidateApproval,
    ): RedirectResponse {
        $invalidateApproval->handle($article, $this->actor($request));

        return to_route('admin.articles.edit', $article)
            ->with('success', 'অনুমোদন বাতিল করে নতুন খসড়া তৈরি হয়েছে।');
    }

    private function actor(ArticlePublishRequest $request): User
    {
        $user = $request->user();
        abort_unless($user instanceof User, 403);

        return $user;
    }
}
