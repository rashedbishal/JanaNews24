<?php

namespace Database\Seeders;

use App\Domains\Taxonomy\Enums\CategoryKind;
use App\Domains\Taxonomy\Models\Category;
use Illuminate\Database\Seeder;

class CategorySeeder extends Seeder
{
    /**
     * @var list<array{name: string, slug: string, kind: CategoryKind, route_key: string|null}>
     */
    private const CATEGORIES = [
        ['name' => 'প্রচ্ছদ', 'slug' => 'home', 'kind' => CategoryKind::SystemView, 'route_key' => 'home'],
        ['name' => 'সর্বশেষ', 'slug' => 'latest', 'kind' => CategoryKind::SystemView, 'route_key' => 'latest'],
        ['name' => 'ব্রেকিং নিউজ', 'slug' => 'breaking', 'kind' => CategoryKind::SystemView, 'route_key' => 'breaking'],
        ['name' => 'বাংলাদেশ', 'slug' => 'bangladesh', 'kind' => CategoryKind::Editorial, 'route_key' => null],
        ['name' => 'সারাদেশ', 'slug' => 'saradesh', 'kind' => CategoryKind::Editorial, 'route_key' => null],
        ['name' => 'রাজনীতি', 'slug' => 'politics', 'kind' => CategoryKind::Editorial, 'route_key' => null],
        ['name' => 'আন্তর্জাতিক', 'slug' => 'international', 'kind' => CategoryKind::Editorial, 'route_key' => null],
        ['name' => 'অর্থনীতি', 'slug' => 'economy', 'kind' => CategoryKind::Editorial, 'route_key' => null],
        ['name' => 'খেলাধুলা', 'slug' => 'sports', 'kind' => CategoryKind::Editorial, 'route_key' => null],
        ['name' => 'বিনোদন', 'slug' => 'entertainment', 'kind' => CategoryKind::Editorial, 'route_key' => null],
        ['name' => 'প্রযুক্তি', 'slug' => 'technology', 'kind' => CategoryKind::Editorial, 'route_key' => null],
        ['name' => 'শিক্ষা', 'slug' => 'education', 'kind' => CategoryKind::Editorial, 'route_key' => null],
        ['name' => 'স্বাস্থ্য', 'slug' => 'health', 'kind' => CategoryKind::Editorial, 'route_key' => null],
        ['name' => 'জীবনযাপন', 'slug' => 'lifestyle', 'kind' => CategoryKind::Editorial, 'route_key' => null],
        ['name' => 'মতামত', 'slug' => 'opinion', 'kind' => CategoryKind::Editorial, 'route_key' => null],
        ['name' => 'ছবি', 'slug' => 'photos', 'kind' => CategoryKind::SystemView, 'route_key' => 'photos'],
        ['name' => 'ভিডিও', 'slug' => 'videos', 'kind' => CategoryKind::SystemView, 'route_key' => 'videos'],
        ['name' => 'বিশেষ প্রতিবেদন', 'slug' => 'special-report', 'kind' => CategoryKind::Editorial, 'route_key' => null],
    ];

    public function run(): void
    {
        foreach (self::CATEGORIES as $index => $category) {
            Category::query()->updateOrCreate(
                ['slug' => $category['slug']],
                [
                    'name' => $category['name'],
                    'kind' => $category['kind']->value,
                    'route_key' => $category['route_key'],
                    'show_in_menu' => true,
                    'display_order' => $index + 1,
                    'is_active' => true,
                ],
            );
        }
    }
}
