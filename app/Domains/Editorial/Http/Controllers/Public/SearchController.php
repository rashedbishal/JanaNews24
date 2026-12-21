<?php

namespace App\Domains\Editorial\Http\Controllers\Public;

use App\Domains\Editorial\Services\ArticleSearch;
use App\Domains\Editorial\Services\PublicArticleListings;
use App\Domains\Editorial\Services\PublicListingPage;
use App\Domains\Taxonomy\Enums\CategoryKind;
use App\Domains\Taxonomy\Models\Category;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class SearchController
{
    public function __invoke(
        Request $request,
        ArticleSearch $search,
        PublicArticleListings $articleListings,
        PublicListingPage $page,
    ): Response {
        $validated = $request->validate([
            'q' => ['nullable', 'string', 'max:100'],
            'category' => [
                'nullable',
                'string',
                Rule::exists('categories', 'slug')
                    ->where('kind', CategoryKind::Editorial->value)
                    ->where('is_active', true),
            ],
            'from' => ['nullable', 'date_format:Y-m-d'],
            'to' => ['nullable', 'date_format:Y-m-d', 'after_or_equal:from'],
            'page' => ['nullable', 'integer', 'min:1'],
        ]);

        $categorySlug = $validated['category'] ?? null;
        $categoryId = $categorySlug === null
            ? null
            : (int) Category::query()->where('slug', $categorySlug)->value('id');
        $query = trim((string) ($validated['q'] ?? ''));
        $from = $validated['from'] ?? null;
        $to = $validated['to'] ?? null;
        $results = $search->search(
            $query,
            $categoryId,
            $from,
            $to,
            (int) ($validated['page'] ?? 1),
            $categorySlug,
        );
        $terms = $search->terms($query);
        $cards = $articleListings->toCards($results->getCollection());

        foreach ($results->getCollection()->values() as $index => $article) {
            $cards[$index]['snippet'] = $search->snippet($article, $terms);
        }

        $props = $page->props(
            'সংবাদ অনুসন্ধান',
            'শিরোনাম ও সংবাদবিবরণে প্রকাশিত খবর খুঁজুন।',
            route('public.search'),
            $results->toArray(),
            [
                'query' => $query,
                'filters' => [
                    'category' => $categorySlug,
                    'from' => $from,
                    'to' => $to,
                ],
                'categories' => Category::query()
                    ->where('kind', CategoryKind::Editorial->value)
                    ->where('is_active', true)
                    ->orderBy('display_order')
                    ->orderBy('name')
                    ->get(['name', 'slug'])
                    ->map(static fn (Category $category): array => [
                        'name' => $category->name,
                        'slug' => $category->slug,
                    ])
                    ->all(),
                'highlight_terms' => $terms,
            ],
        );
        $props['articles']['data'] = $cards;

        return Inertia::render('public/search', $props);
    }
}
