<?php

namespace App\Domains\Editorial\Http\Requests\Admin;

class ClaimArticleRequest extends ArticleWorkflowRequest
{
    /**
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        return [];
    }
}
