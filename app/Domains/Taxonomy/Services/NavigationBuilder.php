<?php

namespace App\Domains\Taxonomy\Services;

use App\Domains\Taxonomy\Enums\CategoryKind;
use App\Domains\Taxonomy\Models\Category;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Route;

/**
 * @phpstan-type NavigationNode array{id: int, name: string, slug: string, href: string, children: list<NavigationNode>}
 */
class NavigationBuilder
{
    public const CACHE_KEY = 'nav:main';

    /**
     * @return list<NavigationNode>
     */
    public function build(): array
    {
        return Cache::remember(self::CACHE_KEY, now()->addMinutes(15), function (): array {
            $categories = Category::query()
                ->where('is_active', true)
                ->where('show_in_menu', true)
                ->orderBy('display_order')
                ->orderBy('id')
                ->get(['id', 'parent_id', 'name', 'slug', 'kind', 'route_key']);

            return $this->buildChildren($categories, null);
        });
    }

    /**
     * @param  Collection<int, Category>  $categories
     * @return list<NavigationNode>
     */
    private function buildChildren(Collection $categories, ?int $parentId): array
    {
        return array_values($categories
            ->filter(fn (Category $category): bool => ($category->parent_id === null ? null : (int) $category->parent_id) === $parentId)
            ->map(fn (Category $category): array => [
                'id' => (int) $category->getKey(),
                'name' => $category->name,
                'slug' => $category->slug,
                'href' => $this->hrefFor($category),
                'children' => $this->buildChildren($categories, (int) $category->getKey()),
            ])
            ->all());
    }

    private function hrefFor(Category $category): string
    {
        if ($category->kind === CategoryKind::SystemView && is_string($category->route_key)) {
            $routeName = 'public.'.$category->route_key;

            return Route::has($routeName)
                ? route($routeName, [], false)
                : '/'.ltrim($category->route_key, '/');
        }

        return '/category/'.rawurlencode($category->slug);
    }
}
