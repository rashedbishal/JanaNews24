<?php

namespace App\Domains\Editorial\Http\Controllers\Admin;

use App\Domains\Editorial\Actions\ApproveRevision;
use App\Domains\Editorial\Actions\ClaimArticle;
use App\Domains\Editorial\Actions\ReassignClaim;
use App\Domains\Editorial\Actions\RejectRevision;
use App\Domains\Editorial\Actions\ReleaseClaim;
use App\Domains\Editorial\Actions\ReopenArticle;
use App\Domains\Editorial\Actions\RequestRevision;
use App\Domains\Editorial\Actions\SubmitRevision;
use App\Domains\Editorial\Actions\WithdrawSubmission;
use App\Domains\Editorial\Http\Requests\Admin\ApproveRevisionRequest;
use App\Domains\Editorial\Http\Requests\Admin\ArticleWorkflowRequest;
use App\Domains\Editorial\Http\Requests\Admin\ClaimArticleRequest;
use App\Domains\Editorial\Http\Requests\Admin\ReassignClaimRequest;
use App\Domains\Editorial\Http\Requests\Admin\RejectRevisionRequest;
use App\Domains\Editorial\Http\Requests\Admin\ReleaseClaimRequest;
use App\Domains\Editorial\Http\Requests\Admin\ReopenArticleRequest;
use App\Domains\Editorial\Http\Requests\Admin\RequestRevisionRequest;
use App\Domains\Editorial\Http\Requests\Admin\SubmitRevisionRequest;
use App\Domains\Editorial\Http\Requests\Admin\WithdrawSubmissionRequest;
use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Models\User;
use Illuminate\Http\RedirectResponse;

class ArticleWorkflowController
{
    public function submit(
        SubmitRevisionRequest $request,
        Article $article,
        SubmitRevision $submitRevision,
    ): RedirectResponse {
        $submitRevision->handle($article, $this->actor($request));

        return back()->with('success', 'সংবাদটি পর্যালোচনার জন্য জমা হয়েছে।');
    }

    public function withdraw(
        WithdrawSubmissionRequest $request,
        Article $article,
        WithdrawSubmission $withdrawSubmission,
    ): RedirectResponse {
        $withdrawSubmission->handle($article, $this->actor($request));

        return back()->with('success', 'সংবাদের জমা প্রত্যাহার করা হয়েছে।');
    }

    public function claim(
        ClaimArticleRequest $request,
        Article $article,
        ClaimArticle $claimArticle,
    ): RedirectResponse {
        $claimArticle->handle($article, $this->actor($request));

        return back()->with('success', 'সংবাদটি আপনার নামে দাবি করা হয়েছে।');
    }

    public function release(
        ReleaseClaimRequest $request,
        Article $article,
        ReleaseClaim $releaseClaim,
    ): RedirectResponse {
        $releaseClaim->handle(
            $article,
            $this->actor($request),
            $request->validated('remarks'),
        );

        return back()->with('success', 'সংবাদটির দাবি ছেড়ে দেওয়া হয়েছে।');
    }

    public function reassign(
        ReassignClaimRequest $request,
        Article $article,
        ReassignClaim $reassignClaim,
    ): RedirectResponse {
        $assignee = User::query()->findOrFail((int) $request->validated('assigned_editor_id'));
        $reassignClaim->handle(
            $article,
            $this->actor($request),
            $assignee,
            $request->validated('remarks'),
        );

        return back()->with('success', 'সংবাদটির দাবি নতুন সম্পাদকের কাছে হস্তান্তর করা হয়েছে।');
    }

    public function requestRevision(
        RequestRevisionRequest $request,
        Article $article,
        RequestRevision $requestRevision,
    ): RedirectResponse {
        $requestRevision->handle(
            $article,
            $this->actor($request),
            $request->validated('remarks'),
        );

        return back()->with('success', 'লেখককে সংশোধনের অনুরোধ পাঠানো হয়েছে।');
    }

    public function approve(
        ApproveRevisionRequest $request,
        Article $article,
        ApproveRevision $approveRevision,
    ): RedirectResponse {
        $approveRevision->handle(
            $article,
            $this->actor($request),
            $request->validated('remarks'),
        );

        return back()->with('success', 'সংবাদটি অনুমোদন করা হয়েছে।');
    }

    public function reject(
        RejectRevisionRequest $request,
        Article $article,
        RejectRevision $rejectRevision,
    ): RedirectResponse {
        $rejectRevision->handle(
            $article,
            $this->actor($request),
            $request->validated('remarks'),
        );

        return back()->with('success', 'সংবাদটি প্রত্যাখ্যান করা হয়েছে।');
    }

    public function reopen(
        ReopenArticleRequest $request,
        Article $article,
        ReopenArticle $reopenArticle,
    ): RedirectResponse {
        $reopenArticle->handle($article, $this->actor($request));

        return back()->with('success', 'সংবাদটি নতুন খসড়া হিসেবে খোলা হয়েছে।');
    }

    private function actor(ArticleWorkflowRequest $request): User
    {
        $user = $request->user();
        abort_unless($user instanceof User, 403);

        return $user;
    }
}
