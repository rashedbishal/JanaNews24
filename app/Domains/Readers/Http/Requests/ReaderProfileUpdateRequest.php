<?php

namespace App\Domains\Readers\Http\Requests;

use App\Domains\Readers\Models\Reader;
use Illuminate\Foundation\Http\FormRequest;

class ReaderProfileUpdateRequest extends FormRequest
{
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
            'name' => ['required', 'string', 'max:150'],
            'phone' => ['nullable', 'string', 'max:20'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'name.required' => 'আপনার নাম লিখুন।',
            'name.max' => 'নাম ১৫০ অক্ষরের মধ্যে হতে হবে।',
            'phone.max' => 'ফোন নম্বর ২০ অক্ষরের মধ্যে হতে হবে।',
        ];
    }
}
