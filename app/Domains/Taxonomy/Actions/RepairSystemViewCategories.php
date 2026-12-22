<?php

namespace App\Domains\Taxonomy\Actions;

use App\Domains\Homepage\Enums\HomepageSourceType;
use App\Domains\Homepage\Models\HomepageSection;
use App\Domains\Taxonomy\Enums\CategoryKind;
use App\Domains\Taxonomy\Models\Category;
use App\Domains\Taxonomy\Support\SystemViewCategories;
use Illuminate\Support\Facades\DB;

class RepairSystemViewCategories
{
    /**
     * @return array{
     *     missing: list<string>,
     *     mismatched: list<array{slug: string, id: int, reasons: list<string>}>,
     *     broken_sections: list<array{id: int, name: string, slug: string, source_category_id: int|null}>,
     *     created: int,
     *     repaired: int
     * }
     */
    public function handle(bool $apply = false): array
    {
        $missing = [];
        $mismatched = [];
        $created = 0;
        $repaired = 0;

        $brokenSections = HomepageSection::query()
            ->where('source_type', HomepageSourceType::Category->value)
            ->leftJoin('categories', 'categories.id', '=', 'homepage_sections.source_category_id')
            ->where(static function ($query): void {
                $query->whereNull('homepage_sections.source_category_id')
                    ->orWhereNull('categories.id');
            })
            ->orderBy('homepage_sections.id')
            ->get([
                'homepage_sections.id',
                'homepage_sections.name',
                'homepage_sections.slug',
                'homepage_sections.source_category_id',
            ])
            ->map(static fn ($row): array => [
                'id' => (int) $row->id,
                'name' => (string) $row->name,
                'slug' => (string) $row->slug,
                'source_category_id' => $row->source_category_id === null ? null : (int) $row->source_category_id,
            ])
            ->values()
            ->all();

        $process = function () use ($apply, &$missing, &$mismatched, &$created, &$repaired): void {
            foreach (SystemViewCategories::definitions() as $definition) {
                $category = Category::query()
                    ->where('route_key', $definition['route_key'])
                    ->orWhere('slug', $definition['slug'])
                    ->orderByRaw('CASE WHEN route_key = ? THEN 0 ELSE 1 END', [$definition['route_key']])
                    ->first();

                if (! $category instanceof Category) {
                    $missing[] = $definition['route_key'];

                    if ($apply) {
                        Category::withoutSystemGuard(static function () use ($definition): void {
                            Category::query()->create([
                                'name' => $definition['name'],
                                'slug' => $definition['slug'],
                                'kind' => $definition['kind']->value,
                                'route_key' => $definition['route_key'],
                                'parent_id' => null,
                                'show_in_menu' => true,
                                'display_order' => $definition['display_order'],
                                'is_active' => true,
                            ]);
                        });
                        $created++;
                    }

                    continue;
                }

                $reasons = [];
                $rawKind = (string) $category->getRawOriginal('kind');

                if ($rawKind !== CategoryKind::SystemView->value) {
                    $reasons[] = "kind is '{$rawKind}' (expected 'system_view')";
                }

                if ($category->route_key !== $definition['route_key']) {
                    $currentRouteKey = $category->route_key ?? 'null';
                    $reasons[] = "route_key is '{$currentRouteKey}' (expected '{$definition['route_key']}')";
                }

                if ($category->parent_id !== null) {
                    $reasons[] = "parent_id is {$category->parent_id} (expected null)";
                }

                if ($reasons === []) {
                    continue;
                }

                $mismatched[] = [
                    'slug' => $category->slug,
                    'id' => (int) $category->getKey(),
                    'reasons' => $reasons,
                ];

                if ($apply) {
                    Category::withoutSystemGuard(static function () use ($category, $definition): void {
                        $category->forceFill([
                            'kind' => $definition['kind']->value,
                            'route_key' => $definition['route_key'],
                            'parent_id' => null,
                        ])->save();
                    });
                    $repaired++;
                }
            }
        };

        if ($apply) {
            DB::transaction($process);
        } else {
            $process();
        }

        return [
            'missing' => $missing,
            'mismatched' => $mismatched,
            'broken_sections' => array_values($brokenSections),
            'created' => $created,
            'repaired' => $repaired,
        ];
    }
}
