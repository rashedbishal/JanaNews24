<?php

namespace App\Domains\Media\Http\Requests\Admin;

use App\Domains\Media\Enums\MediaType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class MediaIndexRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'type' => ['nullable', 'string', Rule::in(array_column(MediaType::cases(), 'value'))],
            'search' => ['nullable', 'string', 'max:100'],
        ];
    }
}
