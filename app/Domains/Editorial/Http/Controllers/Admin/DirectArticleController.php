<?php

namespace App\Domains\Editorial\Http\Controllers\Admin;

use App\Domains\Editorial\Actions\PostArchivedArticle;
use App\Domains\Editorial\Actions\PostArticle;
use App\Domains\Editorial\Actions\PublishScheduledArticle;
use App\Domains\Editorial\Actions\UpdateArticle;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Http\Requests\Admin\PostArticleRequest;
use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class DirectArticleController
{
    public function store(PostArticleRequest $request, PostArticle $postArticle): RedirectResponse
    {
        $article = $postArticle->handle($this->actor($request), $request->validated());

        return to_route('admin.articles.index')
            ->with('success', $article->status === ArticleStatus::Scheduled
                ? __('admin.flash.article_scheduled')
                : __('admin.flash.article_published'));
    }

    public function update(
        PostArticleRequest $request,
        Article $article,
        UpdateArticle $updateArticle,
    ): RedirectResponse {
        $updateArticle->handle($article, $this->actor($request), $request->validated());

        return back()->with('success', __('admin.flash.article_content_saved'));
    }

    public function repost(
        PostArticleRequest $request,
        Article $article,
        PostArchivedArticle $postArchivedArticle,
    ): RedirectResponse {
        $postArchivedArticle->handle($article, $this->actor($request), $request->validated());

        return back()->with('success', __('admin.flash.article_reposted'));
    }

    public function publishNow(
        Request $request,
        Article $article,
        PublishScheduledArticle $publishScheduledArticle,
    ): RedirectResponse {
        $publishScheduledArticle->handle($article, $this->actor($request));

        return back()->with('success', __('admin.flash.article_published'));
    }

    private function actor(Request $request): User
    {
        $user = $request->user();
        abort_unless($user instanceof User, 403);

        return $user;
    }
}
