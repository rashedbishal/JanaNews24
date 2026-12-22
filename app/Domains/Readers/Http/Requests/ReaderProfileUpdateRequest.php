<?php

namespace App\Domains\Readers\Http\Requests;

use App\Domains\Readers\Models\Reader;
use Illuminate\Foundation\Http\FormRequest;

class ReaderProfileUpdateRequest extends FormRequest
{
    public const NAME_MAX = 150;

    public const PHONE_MAX = 20;

    public function authorize(): bool
    {
        return $this->user('reader') instanceof Reader;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:'.self::NAME_MAX],
            'phone' => ['nullable', 'string', 'max:'.self::PHONE_MAX],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'name.required' => __('requests.reader_profile.name_required'),
            'name.max' => __('requests.reader_profile.name_max', ['max' => self::NAME_MAX]),
            'phone.max' => __('requests.reader_profile.phone_max', ['max' => self::PHONE_MAX]),
        ];
    }
}
