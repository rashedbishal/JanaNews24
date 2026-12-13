<?php

namespace App\Domains\NoticeStrip\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class ReorderNoticeStripsRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'order' => ['required', 'array', 'list'],
            'order.*' => ['required', 'integer', 'distinct', 'exists:notice_strips,id'],
        ];
    }
}
