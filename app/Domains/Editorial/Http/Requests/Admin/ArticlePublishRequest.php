<?php

namespace App\Domains\Editorial\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class ArticlePublishRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        return $this->route()->getName() === 'admin.articles.schedule'
            ? ['scheduled_at' => ['required', 'date_format:Y-m-d\TH:i']]
            : [];
    }
}
