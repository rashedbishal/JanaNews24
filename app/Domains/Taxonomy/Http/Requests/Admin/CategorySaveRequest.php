<?php

namespace App\Domains\Taxonomy\Http\Requests\Admin;

use App\Domains\Media\Enums\MediaType;
use App\Domains\Taxonomy\Enums\CategoryKind;
use App\Domains\Taxonomy\Models\Category;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class CategorySaveRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        $nameEn = $this->input('name_en');

        if (is_string($nameEn) && blank($this->input('slug'))) {
            $this->merge(['slug' => Str::slug($nameEn)]);
        }

        $parentId = $this->input('parent_id');
        $imageMediaId = $this->input('image_media_id');

        $this->merge([
            'parent_id' => is_numeric($parentId) ? (int) $parentId : $parentId,
            'image_media_id' => is_numeric($imageMediaId) ? (int) $imageMediaId : $imageMediaId,
            'show_in_menu' => $this->boolean('show_in_menu'),
            'is_active' => $this->boolean('is_active'),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $category = $this->route('category');
        $slug = Rule::unique('categories', 'slug');
        $routeKey = Rule::unique('categories', 'route_key');

        if ($category instanceof Category) {
            $slug->ignore($category);
            $routeKey->ignore($category);
        }

        return [
            'name' => ['required', 'string', 'max:40'],
            'name_en' => ['nullable', 'string', 'max:40'],
            'slug' => ['required', 'string', 'max:191', $slug],
            'parent_id' => ['nullable', 'integer', 'exists:categories,id'],
            'description' => ['nullable', 'string', 'max:300'],
            'image_media_id' => [
                'nullable',
                'integer',
                Rule::exists('media', 'id')
                    ->where('media_type', MediaType::Image->value)
                    ->whereNull('deleted_at'),
            ],
            'kind' => ['required', Rule::enum(CategoryKind::class)],
            'route_key' => [
                Rule::requiredIf($this->input('kind') === CategoryKind::SystemView->value),
                'nullable',
                'string',
                'max:50',
                $routeKey,
            ],
            'show_in_menu' => ['required', 'boolean'],
            'is_active' => ['required', 'boolean'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            $category = $this->route('category');
            $parentId = $this->input('parent_id');
            $normalizedParentId = $parentId === null || $parentId === '' ? null : (int) $parentId;
            $isExistingSystemView = $category instanceof Category
                && CategoryKind::from((string) $category->getRawOriginal('kind')) === CategoryKind::SystemView;

            if ($normalizedParentId !== null) {
                $parent = Category::query()->find($normalizedParentId);

                if (
                    $parent !== null
                        && CategoryKind::from((string) $parent->getRawOriginal('kind')) === CategoryKind::SystemView
                ) {
                    $validator->errors()->add('parent_id', __('admin.categories.system_view_cannot_have_children'));
                }

                if ($category instanceof Category) {
                    if ($category->getKey() === $normalizedParentId) {
                        $validator->errors()->add('parent_id', __('requests.category.parent_self'));
                    } elseif ($category->descendants()->contains('id', $normalizedParentId)) {
                        $validator->errors()->add('parent_id', __('requests.category.parent_descendant'));
                    }
                }
            }

            if ($isExistingSystemView) {
                if ((string) $this->input('kind') !== CategoryKind::SystemView->value) {
                    $validator->errors()->add('kind', __('admin.categories.system_view_field_locked'));
                }

                if ($this->input('route_key') !== $category->route_key) {
                    $validator->errors()->add('route_key', __('admin.categories.system_view_field_locked'));
                }

                $originalParentId = $category->parent_id === null ? null : (int) $category->parent_id;
                if ($normalizedParentId !== $originalParentId) {
                    $validator->errors()->add('parent_id', __('admin.categories.system_view_field_locked'));
                }

                if ((string) $this->input('slug') !== (string) $category->slug) {
                    $validator->errors()->add('slug', __('admin.categories.system_view_field_locked'));
                }

                return;
            }

            if ($this->input('kind') === CategoryKind::SystemView->value) {
                $validator->errors()->add(
                    'kind',
                    $category instanceof Category
                        ? __('admin.categories.system_view_cannot_convert')
                        : __('admin.categories.system_view_cannot_create'),
                );
            }
        });
    }
}
