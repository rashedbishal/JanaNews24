<?php

namespace App\Domains\Taxonomy\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Homepage\Models\HomepageSection;
use App\Domains\Taxonomy\Enums\CategoryKind;
use App\Domains\Taxonomy\Models\Category;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class DeleteCategory
{
    public function handle(Category $category): void
    {
        DB::transaction(function () use ($category): void {
            $category = Category::query()
                ->whereKey($category->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            if ((string) $category->getRawOriginal('kind') === CategoryKind::SystemView->value) {
                throw ValidationException::withMessages([
                    'category' => __('admin.categories.system_view_cannot_delete'),
                ]);
            }

            $homepageSections = HomepageSection::query()
                ->where('source_category_id', $category->getKey())
                ->orderBy('display_order')
                ->orderBy('id')
                ->pluck('name')
                ->values();

            if ($homepageSections->isNotEmpty()) {
                $shown = $homepageSections->take(3)->implode(', ');
                $extra = $homepageSections->count() - 3;
                $sectionList = $extra > 0
                    ? __('admin.categories.homepage_section_in_use_more', [
                        'sections' => $shown,
                        'count' => $extra,
                    ])
                    : $shown;

                throw ValidationException::withMessages([
                    'category' => __('admin.categories.homepage_section_in_use', [
                        'sections' => $sectionList,
                    ]),
                ]);
            }

            if ($category->children()->exists() || $category->hasArticleUsage()) {
                throw ValidationException::withMessages([
                    'category' => __('admin.categories.has_children_or_articles'),
                ]);
            }

            $oldValues = Arr::only($category->getAttributes(), CreateCategory::auditedFields());
            $category->delete();

            app(AuditLogger::class)->log(
                'category.deleted',
                $category,
                $oldValues,
                null,
            );
        });
    }
}
