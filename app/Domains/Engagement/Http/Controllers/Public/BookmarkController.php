<?php

namespace App\Domains\Engagement\Http\Controllers\Public;

use App\Domains\Editorial\Models\Article;
use App\Domains\Engagement\Models\Bookmark;
use App\Domains\Readers\Models\Reader;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;

class BookmarkController
{
    public function store(Request $request, int $id): RedirectResponse
    {
        $reader = $request->user('reader');
        abort_unless($reader instanceof Reader, 403);
        $article = Article::query()->publicVisible()->findOrFail($id);

        $reader->bookmarks()->firstOrCreate(
            ['article_id' => $article->getKey()],
            ['created_at' => now()],
        );

        return back()->with('success', 'সংবাদটি বুকমার্কে যোগ হয়েছে।');
    }

    public function destroy(Request $request, int $id): RedirectResponse
    {
        $reader = $request->user('reader');
        abort_unless($reader instanceof Reader, 403);
        $article = Article::query()->publicVisible()->findOrFail($id);

        Bookmark::query()
            ->where('reader_id', $reader->getKey())
            ->where('article_id', $article->getKey())
            ->delete();

        return back()->with('success', 'সংবাদটি বুকমার্ক থেকে সরানো হয়েছে।');
    }
}
