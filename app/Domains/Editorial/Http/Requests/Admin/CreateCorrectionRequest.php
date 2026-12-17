<?php

namespace App\Domains\Editorial\Http\Requests\Admin;

use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Models\User;
use Illuminate\Foundation\Http\FormRequest;

class CreateCorrectionRequest extends FormRequest
{
    public function authorize(): bool
    {
        $user = $this->user();
        $article = $this->route('article');

        return $user instanceof User
            && $article instanceof Article
            && $user->can('correct', $article);
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'correction_note' => ['required', 'string', 'max:1000'],
            'previous_text' => ['nullable', 'string', 'max:2000'],
            'corrected_text' => ['nullable', 'string', 'max:2000'],
            'is_public' => ['required', 'boolean'],
        ];
    }
}
