<?php

namespace App\Domains\Taxonomy\Http\Controllers\Admin;

use App\Domains\Editorial\Models\Article;
use App\Domains\Homepage\Models\HomepageSection;
use App\Domains\Media\Enums\MediaType;
use App\Domains\Media\Models\Media;
use App\Domains\Taxonomy\Actions\CreateCategory;
use App\Domains\Taxonomy\Actions\DeleteCategory;
use App\Domains\Taxonomy\Actions\UpdateCategory;
use App\Domains\Taxonomy\Enums\CategoryKind;
use App\Domains\Taxonomy\Http\Requests\Admin\CategorySaveRequest;
use App\Domains\Taxonomy\Models\Category;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class CategoryController
{
    public function index(): Response
    {
        $categories = Category::query()
            ->withCount(['children', 'articles'])
            ->orderBy('parent_id')
            ->orderBy('display_order')
            ->orderBy('id')
            ->get();
        $articleCategoryIds = Article::query()
            ->whereNotNull('category_id')
            ->distinct()
            ->pluck('category_id')
            ->map(static fn (int|string $id): int => (int) $id)
            ->unique()
            ->all();
        $homepageCategoryIds = HomepageSection::query()
            ->whereNotNull('source_category_id')
            ->distinct()
            ->pluck('source_category_id')
            ->map(static fn (int|string $id): int => (int) $id)
            ->unique()
            ->all();

        $categoryItems = [];

        foreach ($categories as $category) {
            $kind = CategoryKind::from((string) $category->getRawOriginal('kind'));
            $isSystem = $kind === CategoryKind::SystemView;
            $inHomepage = in_array((int) $category->getKey(), $homepageCategoryIds, true);
            $categoryItems[] = [
                'id' => (int) $category->getKey(),
                'parent_id' => $category->parent_id === null ? null : (int) $category->parent_id,
                'name' => $category->name,
                'name_en' => $category->name_en,
                'slug' => $category->slug,
                'kind' => $kind->value,
                'kind_label' => $kind->label(),
                'route_key' => $category->route_key,
                'display_order' => $category->display_order,
                'show_in_menu' => $category->show_in_menu,
                'is_active' => $category->is_active,
                'is_system' => $isSystem,
                'can_delete' => ! $isSystem
                    && ! $inHomepage
                    && $category->children_count === 0
                    && $category->articles_count === 0
                    && ! in_array((int) $category->getKey(), $articleCategoryIds, true),
            ];
        }

        return Inertia::render('admin/categories/index', [
            'categories' => $categoryItems,
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('admin/categories/create', $this->formData());
    }

    public function store(CategorySaveRequest $request, CreateCategory $createCategory): RedirectResponse
    {
        $category = $createCategory->handle($request->validated());

        return to_route('admin.categories.edit', $category)
            ->with('success', __('admin.flash.created', ['entity' => __('admin.entities.category')]));
    }

    public function edit(Category $category): Response
    {
        return Inertia::render('admin/categories/edit', [
            ...$this->formData($category),
            'category' => [
                'id' => (int) $category->getKey(),
                'parent_id' => $category->parent_id === null ? null : (int) $category->parent_id,
                'name' => $category->name,
                'name_en' => $category->name_en,
                'slug' => $category->slug,
                'description' => $category->description,
                'image_media_id' => $category->image_media_id === null ? null : (int) $category->image_media_id,
                'kind' => CategoryKind::from((string) $category->getRawOriginal('kind'))->value,
                'route_key' => $category->route_key,
                'show_in_menu' => $category->show_in_menu,
                'is_active' => $category->is_active,
            ],
        ]);
    }

    public function update(
        CategorySaveRequest $request,
        Category $category,
        UpdateCategory $updateCategory,
    ): RedirectResponse {
        $updateCategory->handle($category, $request->validated());

        return to_route('admin.categories.edit', $category)
            ->with('success', __('admin.flash.updated', ['entity' => __('admin.entities.category')]));
    }

    public function destroy(Category $category, DeleteCategory $deleteCategory): RedirectResponse
    {
        $deleteCategory->handle($category);

        return to_route('admin.categories.index')->with('success', __('admin.flash.deleted', [
            'entity' => __('admin.entities.category'),
        ]));
    }

    /**
     * @return array{
     *   parentOptions: list<array{id: int, label: string}>,
     *   imageOptions: list<array{value: string, label: string}>
     * }
     */
    private function formData(?Category $category = null): array
    {
        $allEditorialCategories = Category::query()
            ->where('kind', CategoryKind::Editorial->value)
            ->orderBy('display_order')
            ->orderBy('name')
            ->get();
        $excludedIds = $category === null
            ? []
            : [$category->getKey(), ...$category->descendants()->modelKeys()];
        $parentOptions = $allEditorialCategories
            ->reject(static fn (Category $option): bool => in_array($option->getKey(), $excludedIds, true))
            ->map(fn (Category $option): array => [
                'id' => (int) $option->getKey(),
                'label' => str_repeat('— ', $this->depth($option, $allEditorialCategories)).$option->name,
            ])
            ->all();

        $imageOptions = Media::query()
            ->where('media_type', MediaType::Image->value)
            ->orderByDesc('id')
            ->limit(100)
            ->get(['id', 'original_name']);

        if (
            $category?->image_media_id !== null
            && ! $imageOptions->contains('id', $category->image_media_id)
        ) {
            $selectedImage = Media::query()
                ->whereKey($category->image_media_id)
                ->where('media_type', MediaType::Image->value)
                ->first(['id', 'original_name']);

            if ($selectedImage !== null) {
                $imageOptions->prepend($selectedImage);
            }
        }

        return [
            'parentOptions' => array_values($parentOptions),
            'imageOptions' => array_values($imageOptions
                ->map(static fn (Media $media): array => [
                    'value' => (string) $media->getKey(),
                    'label' => $media->original_name,
                ])
                ->all()),
        ];
    }

    /**
     * @param  Collection<int, Category>  $categories
     */
    private function depth(Category $category, Collection $categories): int
    {
        $depth = 0;
        $parentId = $category->parent_id;
        $visited = [(int) $category->getKey()];

        while ($parentId !== null && ! in_array((int) $parentId, $visited, true)) {
            $parent = $categories->firstWhere('id', $parentId);

            if (! $parent instanceof Category) {
                break;
            }

            $visited[] = (int) $parent->getKey();
            $parentId = $parent->parent_id;
            $depth++;
        }

        return $depth;
    }
}
