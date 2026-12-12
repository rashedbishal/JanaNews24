<?php

namespace App\Domains\Readers\Http\Controllers\Public;

use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Services\PublicArticleListings;
use App\Domains\Engagement\Models\Bookmark;
use App\Domains\Readers\Models\Reader;
use Illuminate\Database\Eloquent\Relations\Relation;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ReaderBookmarksController
{
    public function __construct(private readonly PublicArticleListings $articleListings) {}

    public function index(Request $request): Response
    {
        $reader = $request->user('reader');
        abort_unless($reader instanceof Reader, 403);

        $bookmarks = $reader->bookmarks()
            ->whereHas('article', fn ($query) => $query->publicVisible())
            ->with(['article' => function (Relation $relation): void {
                $query = $relation->getQuery();
                $query->publicVisible();
                $this->articleListings->selectCardFields($query);
            }])
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(20);

        $articles = $bookmarks->getCollection()
            ->map(static fn (Bookmark $bookmark): ?Article => $bookmark->article)
            ->filter(static fn (?Article $article): bool => $article instanceof Article)
            ->values();

        return Inertia::render('reader/bookmarks', [
            'articles' => [
                'data' => $this->articleListings->toCards($articles),
                'current_page' => $bookmarks->currentPage(),
                'last_page' => $bookmarks->lastPage(),
                'per_page' => $bookmarks->perPage(),
                'total' => $bookmarks->total(),
                'from' => $bookmarks->firstItem(),
                'to' => $bookmarks->lastItem(),
                'links' => $bookmarks->linkCollection()->toArray(),
            ],
            'status' => session()->get('status'),
        ]);
    }
}
