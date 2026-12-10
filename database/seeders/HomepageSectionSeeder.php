<?php

namespace Database\Seeders;

use App\Domains\Homepage\Enums\HomepageSourceType;
use App\Domains\Homepage\Models\HomepageSection;
use App\Domains\Taxonomy\Models\Category;
use Illuminate\Database\Seeder;

class HomepageSectionSeeder extends Seeder
{
    public function run(): void
    {
        $sections = [
            [
                'name' => 'প্রধান সংবাদ',
                'slug' => 'lead-news',
                'layout_type' => 'lead',
                'source_type' => HomepageSourceType::Manual,
                'display_order' => 1,
                'max_items' => 1,
            ],
            [
                'name' => 'আজকের গুরুত্বপূর্ণ খবর',
                'slug' => 'important-today',
                'layout_type' => 'grid',
                'source_type' => HomepageSourceType::Manual,
                'display_order' => 2,
                'max_items' => 6,
            ],
            [
                'name' => 'সর্বশেষ সংবাদ',
                'slug' => 'latest-news',
                'layout_type' => 'list',
                'source_type' => HomepageSourceType::Latest,
                'display_order' => 3,
                'max_items' => 6,
            ],
        ];

        foreach ([
            ['name' => 'বাংলাদেশ', 'slug' => 'bangladesh'],
            ['name' => 'রাজনীতি', 'slug' => 'politics'],
            ['name' => 'আন্তর্জাতিক', 'slug' => 'international'],
            ['name' => 'অর্থনীতি', 'slug' => 'economy'],
            ['name' => 'খেলাধুলা', 'slug' => 'sports'],
            ['name' => 'বিনোদন', 'slug' => 'entertainment'],
            ['name' => 'বিশেষ প্রতিবেদন', 'slug' => 'special-report'],
        ] as $index => $categorySection) {
            $sections[] = [
                'name' => $categorySection['name'],
                'slug' => $categorySection['slug'],
                'layout_type' => 'grid',
                'source_type' => HomepageSourceType::Category,
                'source_category_id' => Category::query()
                    ->where('slug', $categorySection['slug'])
                    ->firstOrFail()
                    ->getKey(),
                'display_order' => $index + 4,
                'max_items' => 6,
            ];
        }

        foreach ($sections as $section) {
            HomepageSection::query()->updateOrCreate(
                ['slug' => $section['slug']],
                [
                    'name' => $section['name'],
                    'layout_type' => $section['layout_type'],
                    'source_type' => $section['source_type']->value,
                    'source_category_id' => $section['source_category_id'] ?? null,
                    'display_order' => $section['display_order'],
                    'max_items' => $section['max_items'],
                    'is_active' => true,
                ],
            );
        }
    }
}
