<?php

namespace App\Domains\Editorial\Http\Requests\Admin;

class ReleaseClaimRequest extends ArticleWorkflowRequest
{
    protected function ability(): string
    {
        return 'release';
    }

    /**
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        return [
            'remarks' => ['nullable', 'string', 'max:5000'],
        ];
    }
}
