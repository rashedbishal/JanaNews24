<?php

namespace Database\Seeders;

use App\Domains\Taxonomy\Enums\CategoryKind;
use App\Domains\Taxonomy\Models\Category;
use App\Domains\Taxonomy\Support\SystemViewCategories;
use Illuminate\Database\Seeder;

class CategorySeeder extends Seeder
{
    /**
     * @var list<string>
     */
    private const ORDER = [
        'home',
        'latest',
        'breaking',
        'bangladesh',
        'saradesh',
        'politics',
        'international',
        'economy',
        'sports',
        'entertainment',
        'technology',
        'education',
        'health',
        'lifestyle',
        'opinion',
        'photos',
        'videos',
        'special-report',
    ];

    /**
     * @var array<string, string>
     */
    private const EDITORIAL_NAMES = [
        'bangladesh' => 'বাংলাদেশ',
        'saradesh' => 'সারাদেশ',
        'politics' => 'রাজনীতি',
        'international' => 'আন্তর্জাতিক',
        'economy' => 'অর্থনীতি',
        'sports' => 'খেলাধুলা',
        'entertainment' => 'বিনোদন',
        'technology' => 'প্রযুক্তি',
        'education' => 'শিক্ষা',
        'health' => 'স্বাস্থ্য',
        'lifestyle' => 'জীবনযাপন',
        'opinion' => 'মতামত',
        'special-report' => 'বিশেষ প্রতিবেদন',
    ];

    public function run(): void
    {
        Category::withoutSystemGuard(function (): void {
            foreach (self::ORDER as $index => $slug) {
                $systemDefinition = SystemViewCategories::findBySlug($slug);

                Category::query()->updateOrCreate(
                    ['slug' => $slug],
                    [
                        'name' => $systemDefinition !== null
                            ? $systemDefinition['name']
                            : (self::EDITORIAL_NAMES[$slug] ?? $slug),
                        'kind' => $systemDefinition !== null
                            ? $systemDefinition['kind']->value
                            : CategoryKind::Editorial->value,
                        'route_key' => $systemDefinition['route_key'] ?? null,
                        'show_in_menu' => true,
                        'display_order' => $index + 1,
                        'is_active' => true,
                    ],
                );
            }
        });
    }
}
