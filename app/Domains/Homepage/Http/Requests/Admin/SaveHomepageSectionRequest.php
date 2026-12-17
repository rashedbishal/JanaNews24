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
                Rule::in(['lead', 'grid-4', 'list', 'category-block', 'ticker-list']),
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
            'name.required' => 'সেকশনের নাম লিখুন।',
            'slug.required' => 'সেকশনের স্লাগ লিখুন।',
            'slug.unique' => 'এই স্লাগটি আগে থেকেই ব্যবহৃত হচ্ছে।',
            'layout_type.in' => 'একটি বৈধ লেআউট নির্বাচন করুন।',
            'source_type.enum' => 'একটি বৈধ সেকশন উৎস নির্বাচন করুন।',
            'source_category_id.required_if' => 'বিভাগ-ভিত্তিক সেকশনের জন্য বিভাগ নির্বাচন করুন।',
            'source_category_id.exists' => 'নির্বাচিত সক্রিয় সম্পাদকীয় বিভাগটি পাওয়া যায়নি।',
            'max_items.max' => 'এই লেআউটের সর্বোচ্চ সংবাদসংখ্যা অতিক্রম করা যাবে না।',
        ];
    }
}
