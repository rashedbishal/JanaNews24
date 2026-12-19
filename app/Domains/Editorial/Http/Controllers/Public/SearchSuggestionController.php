<?php

namespace App\Domains\Editorial\Http\Controllers\Public;

use App\Domains\Editorial\Services\ArticleSearch;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Headlines for the search box dropdown while the reader types. It reuses the
 * results page's search, so both always agree on what matches.
 */
class SearchSuggestionController
{
    private const LIMIT = 6;

    public function __invoke(Request $request, ArticleSearch $search): JsonResponse
    {
        $validated = $request->validate([
            'q' => ['required', 'string', 'min:1', 'max:100'],
        ]);

        $query = trim($validated['q']);

        // Headlines that contain what was typed come first; the rest keep the
        // search's own relevance order (the sort is stable).
        $suggestions = $search
            ->search($query, null, null, null)
            ->getCollection()
            ->sortByDesc(static fn ($article): int => (int) (mb_stripos($article->title, $query) !== false))
            ->take(self::LIMIT)
            ->map(static fn ($article): array => [
                'id' => $article->id,
                'title' => $article->title,
                'url' => route('public.articles.show', [
                    'id' => $article->id,
                    'slug' => $article->slug,
                ], false),
            ])
            ->values()
            ->all();

        return response()->json(['data' => $suggestions]);
    }
}
