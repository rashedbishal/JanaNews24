<?php

namespace App\Domains\Homepage\Http\Controllers\Admin;

use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PublishedArticleSearchController
{
    public function __invoke(Request $request): JsonResponse
    {
        $user = $request->user();
        abort_unless(
            $user instanceof User && $user->hasAnyPermission(['homepage.manage', 'breaking_news.manage']),
            403,
        );

        $validated = $request->validate([
            'q' => ['required', 'string', 'min:1', 'max:100'],
        ]);
        $search = trim($validated['q']);

        $articles = Article::query()
            ->publicVisible()
            ->when($search !== '', static function (Builder $query) use ($search): void {
                $query->where(static function (Builder $query) use ($search): void {
                    $query->where('title', 'like', "%{$search}%")
                        ->orWhere('slug', 'like', "%{$search}%");
                });
            })
            ->orderByDesc('published_at')
            ->orderByDesc('id')
            ->limit(12)
            ->get(['id', 'title', 'slug', 'published_at']);

        return response()->json([
            'articles' => $articles->map(static fn (Article $article): array => [
                'id' => (int) $article->getKey(),
                'title' => $article->title,
                'slug' => $article->slug,
                'published_at' => $article->published_at?->toIso8601String(),
            ])->all(),
        ]);
    }
}
