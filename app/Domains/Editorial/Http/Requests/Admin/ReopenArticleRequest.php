<?php

namespace App\Domains\Editorial\Http\Requests\Admin;

class ReopenArticleRequest extends ArticleWorkflowRequest
{
    protected function ability(): string
    {
        return 'reopen';
    }

    /**
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        return [];
    }
}
