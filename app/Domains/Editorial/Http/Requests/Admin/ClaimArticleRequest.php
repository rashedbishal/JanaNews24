<?php

namespace App\Domains\Editorial\Http\Requests\Admin;

class ClaimArticleRequest extends ArticleWorkflowRequest
{
    protected function ability(): string
    {
        return 'claim';
    }

    /**
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        return [];
    }
}
