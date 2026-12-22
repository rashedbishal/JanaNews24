<?php

namespace App\Domains\Taxonomy\Http\Controllers\Public;

use App\Domains\Editorial\Services\PublicArticleListings;
use App\Domains\Editorial\Services\PublicListingPage;
use App\Domains\Taxonomy\Enums\CategoryKind;
use App\Domains\Taxonomy\Models\Category;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CategoryController
{
    public function show(
        string $slug,
        Request $request,
        PublicArticleListings $articles,
        PublicListingPage $page,
    ): Response {
        $category = Category::query()
            ->where('slug', $slug)
            ->where('is_active', true)
            ->where('kind', CategoryKind::Editorial)
            ->firstOrFail();
        $categoryIds = $category->descendants()
            ->filter(fn (Category $descendant): bool => $descendant->is_active && $descendant->kind === CategoryKind::Editorial)
            ->modelKeys();
        $categoryIds[] = (int) $category->getKey();
        $categoryIds = array_values(array_unique(array_map('intval', $categoryIds)));
        $results = $articles->paginate(
            "category:{$category->getKey()}",
            max(1, $request->integer('page', 1)),
            static function (Builder $query) use ($categoryIds): void {
                $query->where(function (Builder $query) use ($categoryIds): void {
                    $query->whereIn('category_id', $categoryIds)
                        ->orWhereHas('categories', static fn (Builder $categories): Builder => $categories->whereIn('categories.id', $categoryIds));
                });
            },
        );

        $ancestors = [];
        $ancestor = $category;
        while ($ancestor !== null) {
            $ancestors[] = $ancestor;
            $ancestor = $ancestor->parent()->first(['id', 'parent_id', 'name', 'slug']);
        }
        $breadcrumbs = [['label' => __('public.pages.home'), 'href' => route('public.home')]];
        foreach (array_reverse($ancestors) as $ancestor) {
            $breadcrumbs[] = [
                'label' => $ancestor->name,
                'href' => route('public.categories.show', ['slug' => $ancestor->slug]),
            ];
        }
        $children = $category->children()
            ->where('is_active', true)
            ->where('kind', CategoryKind::Editorial)
            ->orderBy('display_order')
            ->get(['id', 'name', 'slug'])
            ->map(static fn (Category $child): array => [
                'name' => $child->name,
                'slug' => $child->slug,
            ])->all();
        $description = $category->description ?: __('public.descriptions.category_latest', [
            'category' => $category->name,
        ]);

        return Inertia::render('public/listing', $page->props(
            $category->name,
            $description,
            route('public.categories.show', ['slug' => $category->slug]),
            $results,
            [
                'breadcrumbs' => $breadcrumbs,
                'chips' => $children,
            ],
        ));
    }
}
