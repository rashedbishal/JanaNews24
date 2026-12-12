<?php

namespace App\Domains\Editorial\Http\Requests\Admin;

class WithdrawSubmissionRequest extends ArticleWorkflowRequest
{
    protected function ability(): string
    {
        return 'withdraw';
    }

    /**
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        return [];
    }
}
