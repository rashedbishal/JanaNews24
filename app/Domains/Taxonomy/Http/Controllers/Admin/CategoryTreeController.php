<?php

namespace App\Domains\Taxonomy\Http\Controllers\Admin;

use App\Domains\Taxonomy\Enums\CategoryKind;
use App\Domains\Taxonomy\Models\Category;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Collection;

class CategoryTreeController
{
    public function __invoke(): JsonResponse
    {
        $categories = Category::query()
            ->where('kind', CategoryKind::Editorial->value)
            ->where('is_active', true)
            ->orderBy('display_order')
            ->orderBy('name')
            ->get();

        return response()->json($this->tree($categories));
    }

    /**
     * @param  Collection<int, Category>  $categories
     * @return list<array<string, mixed>>
     */
    private function tree(Collection $categories, ?int $parentId = null): array
    {
        return array_values($categories
            ->filter(static fn (Category $category): bool => ($category->parent_id === null
                ? null
                : (int) $category->parent_id) === $parentId)
            ->map(fn (Category $category): array => [
                'id' => (int) $category->getKey(),
                'name' => $category->name,
                'slug' => $category->slug,
                'parent_id' => $category->parent_id === null ? null : (int) $category->parent_id,
                'children' => $this->tree($categories, (int) $category->getKey()),
            ])
            ->values()
            ->all());
    }
}
