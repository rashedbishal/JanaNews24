<?php

namespace App\Domains\Readers\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ReaderCodeVerifyRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        if (is_string($this->input('code'))) {
            $this->merge([
                'code' => str_replace(
                    ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'],
                    ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'],
                    trim($this->input('code')),
                ),
            ]);
        }
    }

    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        return [
            'code' => ['required', 'string', 'regex:/^\d{6}$/'],
        ];
    }

    public function messages(): array
    {
        return [
            'code.required' => '৬ সংখ্যার যাচাই কোড লিখুন।',
            'code.regex' => '৬ সংখ্যার একটি বৈধ কোড লিখুন।',
        ];
    }
}
