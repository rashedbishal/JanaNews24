<?php

namespace App\Domains\Homepage\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class SaveHomepageItemRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        if ($this->isMethod('post')) {
            return [
                'article_id' => ['required', 'integer', 'exists:articles,id'],
            ];
        }

        return [
            'is_featured' => ['required', 'boolean'],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'article_id.required' => __('requests.homepage_item.article_required'),
            'starts_at.date' => __('requests.homepage_item.starts_at_invalid'),
            'ends_at.date' => __('requests.homepage_item.ends_at_invalid'),
        ];
    }
}
