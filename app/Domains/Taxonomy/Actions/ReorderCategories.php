<?php

namespace App\Domains\Taxonomy\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Taxonomy\Models\Category;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ReorderCategories
{
    /**
     * @param  list<int|string>  $orderedIds
     */
    public function handle(array $orderedIds): void
    {
        $orderedIds = array_map('intval', $orderedIds);

        DB::transaction(function () use ($orderedIds): void {
            $categories = Category::query()
                ->whereIn('id', $orderedIds)
                ->lockForUpdate()
                ->get();

            if ($categories->count() !== count($orderedIds)) {
                throw ValidationException::withMessages([
                    'order' => 'এক বা একাধিক বিভাগ আর উপলভ্য নেই।',
                ]);
            }

            $parentId = $categories->first()?->parent_id;
            $siblings = Category::query();

            if ($parentId === null) {
                $siblings->whereNull('parent_id');
            } else {
                $siblings->where('parent_id', $parentId);
            }

            $siblings = $siblings
                ->orderBy('display_order')
                ->orderBy('id')
                ->lockForUpdate()
                ->get();
            $currentIds = $siblings->modelKeys();
            $currentSet = $currentIds;
            $requestedSet = $orderedIds;
            sort($currentSet);
            sort($requestedSet);

            if ($currentSet !== $requestedSet) {
                throw ValidationException::withMessages([
                    'order' => 'শুধু একই অভিভাবকের সব বিভাগ একসঙ্গে সাজানো যাবে।',
                ]);
            }

            if ($currentIds === $orderedIds) {
                return;
            }

            $oldValues = ['order' => $currentIds];
            $siblingsById = $siblings->keyBy(static fn (Category $category): int => (int) $category->getKey());

            foreach ($orderedIds as $index => $categoryId) {
                $category = $siblingsById->get($categoryId);

                if (! $category instanceof Category) {
                    throw ValidationException::withMessages([
                        'order' => 'এক বা একাধিক বিভাগ আর উপলভ্য নেই।',
                    ]);
                }

                $category->display_order = $index + 1;
                $category->save();
            }

            app(AuditLogger::class)->log(
                'category.reordered',
                $parentId === null ? 'category_tree' : Category::query()->findOrFail($parentId),
                $oldValues,
                ['order' => $orderedIds],
            );
        });
    }
}
