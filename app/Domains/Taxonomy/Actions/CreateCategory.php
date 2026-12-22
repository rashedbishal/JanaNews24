<?php

namespace App\Domains\Taxonomy\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Taxonomy\Enums\CategoryKind;
use App\Domains\Taxonomy\Models\Category;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CreateCategory
{
    /**
     * @param  array<string, mixed>  $attributes
     */
    public function handle(array $attributes): Category
    {
        if (($attributes['kind'] ?? null) === CategoryKind::SystemView->value) {
            throw ValidationException::withMessages([
                'kind' => __('admin.categories.system_view_cannot_create'),
            ]);
        }

        return DB::transaction(function () use ($attributes): Category {
            $parentId = $attributes['parent_id'] ?? null;
            $siblings = Category::query();

            if ($parentId === null) {
                $siblings->whereNull('parent_id');
            } else {
                $siblings->where('parent_id', $parentId);
            }

            $category = Category::query()->create([
                ...$attributes,
                'parent_id' => $parentId,
                'display_order' => ((int) $siblings->max('display_order')) + 1,
            ]);

            app(AuditLogger::class)->log(
                'category.created',
                $category,
                null,
                Arr::only($category->getAttributes(), self::auditedFields()),
            );

            return $category;
        });
    }

    /**
     * @return list<string>
     */
    public static function auditedFields(): array
    {
        return [
            'parent_id',
            'name',
            'name_en',
            'slug',
            'description',
            'image_media_id',
            'kind',
            'route_key',
            'show_in_menu',
            'display_order',
            'is_active',
        ];
    }
}
