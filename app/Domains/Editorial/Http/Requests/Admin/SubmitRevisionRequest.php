<?php

namespace App\Domains\Editorial\Http\Requests\Admin;

class SubmitRevisionRequest extends ArticleWorkflowRequest
{
    protected function ability(): string
    {
        return 'submit';
    }

    /**
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        return [];
    }
}
