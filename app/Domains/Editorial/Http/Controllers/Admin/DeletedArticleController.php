<?php

namespace App\Domains\Editorial\Http\Controllers\Admin;

use App\Domains\Editorial\Actions\DeleteArticle;
use App\Domains\Editorial\Actions\RestoreDeletedArticle;
use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class DeletedArticleController
{
    public function destroy(
        Request $request,
        Article $article,
        DeleteArticle $deleteArticle,
    ): RedirectResponse {
        $deleteArticle->handle($article, $this->actor($request));

        return to_route('admin.articles.index')
            ->with('success', __('admin.flash.deleted', ['entity' => __('admin.entities.article')]));
    }

    public function restore(
        Request $request,
        int $articleId,
        RestoreDeletedArticle $restoreDeletedArticle,
    ): RedirectResponse {
        $article = Article::withTrashed()->findOrFail($articleId);
        $restoreDeletedArticle->handle($article, $this->actor($request));

        return to_route('admin.articles.index', ['view' => 'deleted'])
            ->with('success', __('admin.flash.article_restored'));
    }

    private function actor(Request $request): User
    {
        $user = $request->user();
        abort_unless($user instanceof User, 403);

        return $user;
    }
}
