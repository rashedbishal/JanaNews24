<?php

namespace App\Domains\Homepage\Http\Controllers\Admin;

use App\Domains\Homepage\Enums\HomepageSourceType;
use App\Domains\Homepage\Models\HomepageItem;
use App\Domains\Homepage\Models\HomepageSection;
use App\Domains\Taxonomy\Enums\CategoryKind;
use App\Domains\Taxonomy\Models\Category;
use Inertia\Inertia;
use Inertia\Response;

class HomepageController
{
    public function index(): Response
    {
        $sections = HomepageSection::query()
            ->with([
                'sourceCategory:id,name,is_active,kind',
                'items' => static fn ($query) => $query
                    ->with('article:id,title,slug,status')
                    ->orderBy('display_order')
                    ->orderBy('id'),
            ])
            ->orderBy('display_order')
            ->orderBy('id')
            ->get()
            ->map(static function (HomepageSection $section): array {
                return [
                    'id' => (int) $section->getKey(),
                    'name' => $section->name,
                    'slug' => $section->slug,
                    'description' => $section->description,
                    'layout_type' => $section->layout_type,
                    'source_type' => $section->source_type->value,
                    'source_category_id' => $section->source_category_id === null
                        ? null
                        : (int) $section->source_category_id,
                    'source_category_name' => $section->sourceCategory?->name,
                    'source_category_warning' => $section->source_type === HomepageSourceType::Category
                        && (
                            $section->sourceCategory === null
                            || ! $section->sourceCategory->is_active
                            || $section->sourceCategory->kind !== CategoryKind::Editorial
                        ),
                    'display_order' => $section->display_order,
                    'max_items' => $section->max_items,
                    'is_active' => $section->is_active,
                    'featured_article_id' => $section->items
                        ->first(static fn (HomepageItem $item): bool => $item->is_featured)
                        ?->article_id,
                    'items' => $section->items
                        ->map(static fn (HomepageItem $item): array => [
                            'id' => (int) $item->getKey(),
                            'article_id' => (int) $item->article_id,
                            'title' => $item->article->title ?? __('admin.labels.article_unavailable'),
                            'slug' => $item->article?->slug,
                            'status' => $item->article?->status?->value,
                            'display_order' => $item->display_order,
                            'is_featured' => $item->is_featured,
                            'starts_at' => $item->starts_at?->toIso8601String(),
                            'ends_at' => $item->ends_at?->toIso8601String(),
                        ])
                        ->values()
                        ->all(),
                ];
            })
            ->values()
            ->all();

        return Inertia::render('admin/homepage/index', [
            'sections' => $sections,
            'categories' => Category::query()
                ->where('kind', CategoryKind::Editorial->value)
                ->where('is_active', true)
                ->orderBy('display_order')
                ->orderBy('name')
                ->get(['id', 'name'])
                ->map(static fn (Category $category): array => [
                    'id' => (int) $category->getKey(),
                    'name' => $category->name,
                ])
                ->all(),
            'layoutOptions' => [
                ['value' => 'lead', 'label' => __('admin.labels.homepage_layout.lead')],
                ['value' => 'grid', 'label' => __('admin.labels.homepage_layout.grid')],
                ['value' => 'grid-4', 'label' => __('admin.labels.homepage_layout.grid_4')],
                ['value' => 'list', 'label' => __('admin.labels.homepage_layout.list')],
                ['value' => 'category-block', 'label' => __('admin.labels.homepage_layout.category_block')],
                ['value' => 'ticker-list', 'label' => __('admin.labels.homepage_layout.ticker_list')],
            ],
            'sourceOptions' => array_map(
                static fn (HomepageSourceType $source): array => [
                    'value' => $source->value,
                    'label' => $source->label(),
                ],
                HomepageSourceType::cases(),
            ),
        ]);
    }
}
