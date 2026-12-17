<?php

namespace App\Domains\BreakingNews\Http\Requests\Admin;

use App\Domains\BreakingNews\Models\BreakingNews;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SaveBreakingNewsRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $article = Rule::exists('articles', 'id')
            ->where('status', 'published')
            ->whereNull('deleted_at');
        $breakingNews = $this->route('breakingNews');
        $uniqueArticle = Rule::unique('breaking_news', 'article_id');
        $articleRule = $article;

        if ($breakingNews instanceof BreakingNews) {
            $uniqueArticle->ignore($breakingNews);

            if ((int) $this->input('article_id') === (int) $breakingNews->article_id) {
                $articleRule = Rule::exists('articles', 'id');
            }
        }

        return [
            'article_id' => ['required', 'integer', $articleRule, $uniqueArticle],
            'headline_override' => ['nullable', 'string', 'max:120'],
            'starts_at' => ['nullable', 'date'],
            'ends_at' => ['nullable', 'date'],
            'is_active' => ['required', 'boolean'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'article_id.required' => 'প্রকাশিত সংবাদ নির্বাচন করুন।',
            'article_id.exists' => 'শুধু বর্তমানে প্রকাশিত সংবাদ ব্রেকিং নিউজে যোগ করা যাবে।',
            'headline_override.max' => 'বিকল্প শিরোনাম ৫০০ অক্ষরের মধ্যে হতে হবে।',
            'starts_at.date' => 'শুরুর সময়টি সঠিক নয়।',
            'ends_at.date' => 'শেষের সময়টি সঠিক নয়।',
        ];
    }
}
