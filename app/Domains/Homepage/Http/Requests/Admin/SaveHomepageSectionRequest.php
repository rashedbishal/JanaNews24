<?php

namespace App\Domains\Homepage\Http\Requests\Admin;

use App\Domains\Homepage\Enums\HomepageSourceType;
use App\Domains\Homepage\Models\HomepageSection;
use App\Domains\Taxonomy\Enums\CategoryKind;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SaveHomepageSectionRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $slug = Rule::unique('homepage_sections', 'slug');
        $section = $this->route('section');

        if ($section instanceof HomepageSection) {
            $slug->ignore($section);
        }

        return [
            'name' => ['required', 'string', 'max:60'],
            'slug' => ['required', 'string', 'max:191', $slug],
            'description' => ['nullable', 'string', 'max:200'],
            'layout_type' => [
                'required',
                Rule::in(['lead', 'grid', 'grid-4', 'list', 'category-block', 'ticker-list']),
            ],
            'source_type' => ['required', Rule::enum(HomepageSourceType::class)],
            'source_category_id' => [
                'nullable',
                'required_if:source_type,category',
                'integer',
                Rule::exists('categories', 'id')
                    ->where('kind', CategoryKind::Editorial->value)
                    ->where('is_active', true),
            ],
            'max_items' => [
                'required',
                'integer',
                'min:1',
                $this->input('layout_type') === 'lead' ? 'max:5' : 'max:100',
            ],
            'is_active' => ['required', 'boolean'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'name.required' => __('requests.homepage_section.name_required'),
            'slug.required' => __('requests.homepage_section.slug_required'),
            'slug.unique' => __('requests.homepage_section.slug_unique'),
            'layout_type.in' => __('requests.homepage_section.layout_invalid'),
            'source_type.enum' => __('requests.homepage_section.source_invalid'),
            'source_category_id.required_if' => __('requests.homepage_section.category_required'),
            'source_category_id.exists' => __('requests.homepage_section.category_unavailable'),
            'max_items.max' => __('requests.homepage_section.max_items'),
        ];
    }
}
