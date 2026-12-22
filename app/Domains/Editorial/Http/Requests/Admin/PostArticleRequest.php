<?php

namespace App\Domains\Editorial\Http\Requests\Admin;

use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Models\Article;
use Carbon\CarbonImmutable;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class PostArticleRequest extends ArticleContentRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $article = $this->route('article');
        $articleId = $article instanceof Article ? $article->getKey() : null;

        return [
            ...parent::rules(),
            'slug' => [
                'required',
                'string',
                'max:191',
                'regex:/\A[a-z0-9]+(?:-[a-z0-9]+)*\z/',
                Rule::unique('articles', 'slug')->ignore($articleId),
            ],
            'status' => [
                'required',
                Rule::in([ArticleStatus::Published->value, ArticleStatus::Scheduled->value]),
            ],
            'published_at' => ['nullable', 'date_format:Y-m-d\TH:i'],
            'go_live_at' => [
                Rule::requiredIf($this->input('status') === ArticleStatus::Scheduled->value),
                'nullable',
                'date_format:Y-m-d\TH:i',
            ],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        parent::withValidator($validator);

        $validator->after(function (Validator $validator): void {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }

            $status = $this->input('status');
            $goLiveAt = $status === ArticleStatus::Published->value
                ? CarbonImmutable::now('Asia/Dhaka')
                : CarbonImmutable::createFromFormat(
                    '!Y-m-d\TH:i',
                    (string) $this->input('go_live_at'),
                    'Asia/Dhaka',
                );

            if ($goLiveAt === null) {
                $validator->errors()->add('go_live_at', __('requests.post_article.go_live_invalid'));

                return;
            }

            if ($status === ArticleStatus::Scheduled->value && $goLiveAt->lessThanOrEqualTo(now('Asia/Dhaka'))) {
                $validator->errors()->add('go_live_at', __('requests.post_article.go_live_future'));

                return;
            }

            $publishedAtInput = $this->input('published_at');
            if ($publishedAtInput !== null) {
                $publishedAt = CarbonImmutable::createFromFormat(
                    '!Y-m-d\TH:i',
                    (string) $publishedAtInput,
                    'Asia/Dhaka',
                );

                if ($publishedAt === null || $publishedAt->greaterThan($goLiveAt)) {
                    $validator->errors()->add(
                        'published_at',
                        __('requests.post_article.published_after_live'),
                    );
                }
            }
        });
    }
}
