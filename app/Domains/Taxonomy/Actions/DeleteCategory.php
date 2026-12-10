<?php

namespace App\Domains\Taxonomy\Actions;

use App\Domains\Audit\Services\AuditLogger;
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

            if ($category->children()->exists() || $category->hasArticleUsage()) {
                throw ValidationException::withMessages([
                    'category' => 'সন্তান বিভাগ বা সংবাদে ব্যবহৃত বিভাগ মুছে ফেলা যাবে না; নিষ্ক্রিয় করুন।',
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
