<?php

namespace App\Domains\Engagement\Http\Requests\Public;

use Illuminate\Foundation\Http\FormRequest;

class SubscribeToNewsletterRequest extends FormRequest
{
    protected function prepareForValidation(): void
    {
        $this->merge([
            'email' => mb_strtolower(trim((string) $this->input('email'))),
            'name' => $this->filled('name') ? trim((string) $this->input('name')) : null,
        ]);
    }

    /**
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        return [
            'email' => ['required', 'email', 'max:191'],
            'name' => ['nullable', 'string', 'max:150'],
            'consent' => ['accepted'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'email.required' => 'আপনার ইমেইল ঠিকানাটি লিখুন।',
            'email.email' => 'সঠিক ইমেইল ঠিকানা লিখুন।',
            'email.max' => 'ইমেইল ঠিকানা ১৯১ অক্ষরের মধ্যে হতে হবে।',
            'name.max' => 'নাম ১৫০ অক্ষরের মধ্যে হতে হবে।',
            'consent.accepted' => 'নিউজলেটার পেতে আপনার সম্মতি দিতে হবে।',
        ];
    }
}
