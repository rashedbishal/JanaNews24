<?php

namespace App\Domains\Editorial\Http\Requests\Admin;

class RequestRevisionRequest extends ArticleWorkflowRequest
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
