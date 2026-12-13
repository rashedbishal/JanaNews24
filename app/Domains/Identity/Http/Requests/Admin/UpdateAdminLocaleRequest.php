<?php

namespace App\Domains\Identity\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class UpdateAdminLocaleRequest extends FormRequest
{
    /**
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        return [
            'locale' => ['required', 'string', 'in:bn,en'],
        ];
    }
}
