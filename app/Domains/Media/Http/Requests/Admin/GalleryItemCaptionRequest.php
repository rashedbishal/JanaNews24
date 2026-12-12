<?php

namespace App\Domains\Media\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class GalleryItemCaptionRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'caption' => ['nullable', 'string', 'max:1000'],
        ];
    }
}
