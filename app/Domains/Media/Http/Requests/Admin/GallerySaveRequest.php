<?php

namespace App\Domains\Media\Http\Requests\Admin;

use App\Domains\Media\Models\Gallery;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class GallerySaveRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $slug = Rule::unique('galleries', 'slug');
        $gallery = $this->route('gallery');

        if ($gallery instanceof Gallery) {
            $slug->ignore($gallery);
        }

        return [
            'title' => ['required', 'string', 'max:500'],
            'slug' => ['required', 'string', 'max:191', 'regex:/\A[a-z0-9]+(?:-[a-z0-9]+)*\z/', $slug],
            'description' => ['nullable', 'string', 'max:10000'],
            'cover_media_id' => [
                'nullable',
                'integer',
                Rule::exists('media', 'id')->where('media_type', 'image')->whereNull('deleted_at'),
            ],
        ];
    }
}
