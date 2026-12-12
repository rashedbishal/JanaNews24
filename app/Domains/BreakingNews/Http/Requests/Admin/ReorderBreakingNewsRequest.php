<?php

namespace App\Domains\BreakingNews\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class ReorderBreakingNewsRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'order' => ['required', 'array', 'min:1'],
            'order.*' => ['required', 'integer', 'distinct'],
        ];
    }
}
