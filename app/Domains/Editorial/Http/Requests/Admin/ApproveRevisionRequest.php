<?php

namespace App\Domains\Editorial\Http\Requests\Admin;

class ApproveRevisionRequest extends ArticleWorkflowRequest
{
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
