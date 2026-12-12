<?php

namespace App\Domains\Media\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class ExternalVideoResolveRequest extends FormRequest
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
            'url' => ['required', 'string', 'url', 'max:500'],
        ];
    }
}
