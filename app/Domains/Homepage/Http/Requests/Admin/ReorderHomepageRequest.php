<?php

namespace App\Domains\Homepage\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class ReorderHomepageRequest extends FormRequest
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
