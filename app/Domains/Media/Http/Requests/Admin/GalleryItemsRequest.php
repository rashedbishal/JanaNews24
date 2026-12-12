<?php

namespace App\Domains\Media\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class GalleryItemsRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'media_ids' => ['required', 'array', 'min:1', 'max:200'],
            'media_ids.*' => [
                'required',
                'integer',
                'distinct',
                Rule::exists('media', 'id')->where('media_type', 'image')->whereNull('deleted_at'),
            ],
        ];
    }
}
