<?php

namespace App\Domains\Taxonomy\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Taxonomy\Enums\CategoryKind;
use App\Domains\Taxonomy\Models\Category;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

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

            $originalKind = CategoryKind::from((string) $category->getRawOriginal('kind'));
            $requestedKind = isset($attributes['kind'])
                ? (string) ($attributes['kind'] instanceof CategoryKind ? $attributes['kind']->value : $attributes['kind'])
                : $originalKind->value;
            $oldParentId = $category->parent_id === null ? null : (int) $category->parent_id;
            $newParentId = array_key_exists('parent_id', $attributes)
                ? ($attributes['parent_id'] === null || $attributes['parent_id'] === '' ? null : (int) $attributes['parent_id'])
                : $oldParentId;

            if ($originalKind === CategoryKind::SystemView) {
                $errors = [];

                if ($requestedKind !== CategoryKind::SystemView->value) {
                    $errors['kind'] = __('admin.categories.system_view_field_locked');
                }

                if (
                    array_key_exists('route_key', $attributes)
                    && $attributes['route_key'] !== $category->route_key
                ) {
                    $errors['route_key'] = __('admin.categories.system_view_field_locked');
                }

                if ($newParentId !== $oldParentId) {
                    $errors['parent_id'] = __('admin.categories.system_view_field_locked');
                }

                if (
                    array_key_exists('slug', $attributes)
                    && (string) $attributes['slug'] !== (string) $category->slug
                ) {
                    $errors['slug'] = __('admin.categories.system_view_field_locked');
                }

                if ($errors !== []) {
                    throw ValidationException::withMessages($errors);
                }
            } elseif ($requestedKind === CategoryKind::SystemView->value) {
                throw ValidationException::withMessages([
                    'kind' => __('admin.categories.system_view_cannot_convert'),
                ]);
            }

            $oldValues = Arr::only($category->getAttributes(), CreateCategory::auditedFields());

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
