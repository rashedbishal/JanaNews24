<?php

namespace App\Domains\Editorial\Http\Controllers\Admin;

use App\Domains\Editorial\Actions\ArchiveArticle;
use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class ArticlePublishController
{
    public function archive(
        Request $request,
        Article $article,
        ArchiveArticle $archiveArticle,
    ): RedirectResponse {
        $archiveArticle->handle($article, $this->actor($request));

        return back()->with('success', __('admin.flash.article_archived'));
    }

    private function actor(Request $request): User
    {
        $user = $request->user();
        abort_unless($user instanceof User, 403);

        return $user;
    }
}
