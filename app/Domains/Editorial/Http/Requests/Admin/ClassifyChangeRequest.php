<?php

namespace App\Domains\Editorial\Http\Requests\Admin;

use App\Domains\Editorial\Enums\ChangeType;
use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ClassifyChangeRequest extends FormRequest
{
    public function authorize(): bool
    {
        $user = $this->user();
        $article = $this->route('article');

        return $user instanceof User
            && $article instanceof Article
            && $user->can('classifyPublishedEdit', $article);
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'change_type' => ['required', Rule::enum(ChangeType::class)],
            'remarks' => ['required', 'string', 'max:2000'],
        ];
    }
}
