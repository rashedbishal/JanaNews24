<?php

namespace App\Domains\Engagement\Http\Requests\Admin;

use App\Domains\Engagement\Enums\CommentStatus;
use Closure;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class BulkModerateCommentsRequest extends FormRequest
{
    /**
     * @return array<string, list<mixed>>
     */
    public function rules(): array
    {
        return [
            'ids' => [
                'required',
                'array',
                'min:1',
                'max:'.(int) config('comments.max_bulk_ids', 200),
            ],
            'ids.*' => [
                'required',
                static function (string $attribute, mixed $value, Closure $fail): void {
                    if (! is_int($value) || $value < 1) {
                        $fail(__('comments.bulk_id_positive_integer'));
                    }
                },
            ],
            'status' => [
                'required',
                'string',
                Rule::in([
                    CommentStatus::Approved->value,
                    CommentStatus::Rejected->value,
                    CommentStatus::Spam->value,
                    CommentStatus::Hidden->value,
                ]),
            ],
            'note' => ['nullable', 'string', 'max:500'],
        ];
    }
}
