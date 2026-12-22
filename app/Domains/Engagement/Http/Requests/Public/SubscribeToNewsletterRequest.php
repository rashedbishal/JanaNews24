<?php

namespace App\Domains\Engagement\Http\Requests\Public;

use Illuminate\Foundation\Http\FormRequest;

class SubscribeToNewsletterRequest extends FormRequest
{
    public const EMAIL_MAX = 191;

    public const NAME_MAX = 150;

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
            'email' => ['required', 'email', 'max:'.self::EMAIL_MAX],
            'name' => ['nullable', 'string', 'max:'.self::NAME_MAX],
            'consent' => ['accepted'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'email.required' => __('newsletter.validation.email_required'),
            'email.email' => __('newsletter.validation.email_invalid'),
            'email.max' => __('newsletter.validation.email_max', ['max' => self::EMAIL_MAX]),
            'name.max' => __('newsletter.validation.name_max', ['max' => self::NAME_MAX]),
            'consent.accepted' => __('newsletter.validation.consent_required'),
        ];
    }
}
