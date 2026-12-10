<?php

namespace App\Domains\Contributors\Http\Requests\Admin;

use App\Domains\Contributors\Enums\ContributorType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ContributorIndexRequest extends FormRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'type' => ['nullable', Rule::enum(ContributorType::class)],
            'active' => ['nullable', 'in:active,inactive'],
            'linked' => ['nullable', 'in:linked,unlinked'],
        ];
    }
}
