<?php

namespace App\Domains\Taxonomy\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class CategoryOrderRequest extends FormRequest
{
    /**
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        return [
            'order' => ['required', 'array', 'min:1'],
            'order.*' => ['required', 'integer', 'distinct', 'exists:categories,id'],
        ];
    }
}
