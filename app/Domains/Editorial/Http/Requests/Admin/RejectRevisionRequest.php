<?php

namespace App\Domains\Editorial\Http\Requests\Admin;

class RejectRevisionRequest extends ArticleWorkflowRequest
{
    /**
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        return [
            'remarks' => ['required', 'string', 'min:1', 'max:5000'],
        ];
    }
}
