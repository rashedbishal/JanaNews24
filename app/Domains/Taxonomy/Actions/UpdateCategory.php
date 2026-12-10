<?php

namespace App\Domains\Taxonomy\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Taxonomy\Models\Category;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;

class UpdateCategory
{
    /**
     * @param  array<string, mixed>  $attributes
     */
    public function handle(Category $category, array $attributes): Category
    {
        return DB::transaction(function () use ($category, $attributes): Category {
            $category = Category::query()
                ->whereKey($category->getKey())
                ->lockForUpdate()
                ->firstOrFail();
            $oldValues = Arr::only($category->getAttributes(), CreateCategory::auditedFields());
            $oldParentId = $category->parent_id;
            $newParentId = $attributes['parent_id'] ?? null;

            if ($oldParentId !== $newParentId) {
                $siblings = Category::query();

                if ($newParentId === null) {
                    $siblings->whereNull('parent_id');
                } else {
                    $siblings->where('parent_id', $newParentId);
                }

                $attributes['display_order'] = ((int) $siblings->max('display_order')) + 1;
            }

            $category->fill($attributes);
            $category->save();

            if ($category->wasChanged(CreateCategory::auditedFields())) {
                app(AuditLogger::class)->log(
                    'category.updated',
                    $category,
                    $oldValues,
                    Arr::only($category->getAttributes(), CreateCategory::auditedFields()),
                );
            }

            return $category;
        });
    }
}
