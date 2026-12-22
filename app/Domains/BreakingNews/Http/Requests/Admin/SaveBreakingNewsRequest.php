<?php

namespace App\Domains\BreakingNews\Http\Requests\Admin;

use App\Domains\BreakingNews\Models\BreakingNews;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SaveBreakingNewsRequest extends FormRequest
{
    public const HEADLINE_MAX = 120;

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
            'headline_override' => ['nullable', 'string', 'max:'.self::HEADLINE_MAX],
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
            'article_id.required' => __('requests.breaking_news.article_required'),
            'article_id.exists' => __('requests.breaking_news.article_exists'),
            'headline_override.max' => __('requests.breaking_news.headline_max', [
                'max' => self::HEADLINE_MAX,
            ]),
            'starts_at.date' => __('requests.breaking_news.starts_at_date'),
            'ends_at.date' => __('requests.breaking_news.ends_at_date'),
        ];
    }
}
