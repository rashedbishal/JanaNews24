<?php

namespace App\Domains\Taxonomy\Support;

use App\Domains\Taxonomy\Enums\CategoryKind;

final class SystemViewCategories
{
    /**
     * @var list<array{name: string, slug: string, kind: CategoryKind, route_key: string, display_order: int}>
     */
    private const DEFINITIONS = [
        ['name' => 'প্রচ্ছদ', 'slug' => 'home', 'kind' => CategoryKind::SystemView, 'route_key' => 'home', 'display_order' => 1],
        ['name' => 'সর্বশেষ', 'slug' => 'latest', 'kind' => CategoryKind::SystemView, 'route_key' => 'latest', 'display_order' => 2],
        ['name' => 'ব্রেকিং নিউজ', 'slug' => 'breaking', 'kind' => CategoryKind::SystemView, 'route_key' => 'breaking', 'display_order' => 3],
        ['name' => 'ছবি', 'slug' => 'photos', 'kind' => CategoryKind::SystemView, 'route_key' => 'photos', 'display_order' => 16],
        ['name' => 'ভিডিও', 'slug' => 'videos', 'kind' => CategoryKind::SystemView, 'route_key' => 'videos', 'display_order' => 17],
    ];

    /**
     * @return list<array{name: string, slug: string, kind: CategoryKind, route_key: string, display_order: int}>
     */
    public static function definitions(): array
    {
        return self::DEFINITIONS;
    }

    /**
     * @return array{name: string, slug: string, kind: CategoryKind, route_key: string, display_order: int}|null
     */
    public static function findBySlug(string $slug): ?array
    {
        foreach (self::DEFINITIONS as $definition) {
            if ($definition['slug'] === $slug) {
                return $definition;
            }
        }

        return null;
    }
}
