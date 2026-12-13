<?php

namespace App\Domains\Editorial\Http\Requests\Admin;

class ReopenArticleRequest extends ArticleWorkflowRequest
{
    /**
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        return [];
    }
}
