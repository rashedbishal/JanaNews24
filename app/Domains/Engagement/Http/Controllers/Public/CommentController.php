<?php

namespace App\Domains\Engagement\Http\Controllers\Public;

use App\Domains\Editorial\Models\Article;
use App\Domains\Engagement\Actions\SubmitComment;
use App\Domains\Engagement\Http\Requests\Public\StoreCommentRequest;
use App\Domains\Engagement\Services\CommentsEnabled;
use App\Domains\Readers\Models\Reader;
use Illuminate\Http\RedirectResponse;
use Symfony\Component\HttpKernel\Exception\HttpException;

class CommentController
{
    public function store(
        StoreCommentRequest $request,
        int $id,
        CommentsEnabled $commentsEnabled,
        SubmitComment $submitComment,
    ): RedirectResponse {
        abort_unless($commentsEnabled->isEnabled(), 403, 'মন্তব্য গ্রহণ বন্ধ রয়েছে।');

        $article = Article::query()->publicVisible()->findOrFail($id);
        abort_unless($article->allow_comments, 403, 'এই সংবাদে মন্তব্য গ্রহণ করা হচ্ছে না।');

        $reader = $request->user('reader');
        if ($reader instanceof Reader && ! $reader->hasVerifiedEmail()) {
            throw new HttpException(403, 'মন্তব্য করতে আগে আপনার ইমেইল যাচাই করুন।');
        }

        $validated = $request->validated();
        $submitComment->handle(
            $article,
            (string) $validated['body'],
            $reader instanceof Reader ? $reader : null,
            isset($validated['name']) ? (string) $validated['name'] : null,
            isset($validated['email']) ? (string) $validated['email'] : null,
            isset($validated['parent_id']) ? (int) $validated['parent_id'] : null,
            hash('sha256', (string) $request->ip().(string) config('app.key')),
            $request->userAgent(),
        );

        return back()->with('success', 'আপনার মন্তব্যটি পর্যালোচনার জন্য পাঠানো হয়েছে।');
    }
}
