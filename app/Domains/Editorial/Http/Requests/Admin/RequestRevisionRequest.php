<?php

namespace App\Domains\Editorial\Http\Requests\Admin;

class RequestRevisionRequest extends ArticleWorkflowRequest
{
    protected function ability(): string
    {
        return 'requestRevision';
    }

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
