<?php

namespace App\Domains\Taxonomy\Http\Requests\Admin;

use App\Domains\Taxonomy\Models\Tag;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class TagSaveRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $slug = Rule::unique('tags', 'slug');
        $tag = $this->route('tag');

        if ($tag instanceof Tag) {
            $slug->ignore($tag);
        }

        return [
            'name' => ['required', 'string', 'max:100'],
            'slug' => ['required', 'string', 'max:191', $slug],
        ];
    }
}
