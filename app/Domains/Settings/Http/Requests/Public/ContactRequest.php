<?php

namespace App\Domains\Settings\Http\Requests\Public;

use Illuminate\Foundation\Http\FormRequest;

class ContactRequest extends FormRequest
{
    public const NAME_MAX = 150;

    public const EMAIL_MAX = 191;

    public const MESSAGE_MAX = 5000;

    /**
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:'.self::NAME_MAX],
            'email' => ['required', 'email:rfc', 'max:'.self::EMAIL_MAX],
            'message' => ['required', 'string', 'max:'.self::MESSAGE_MAX],
            'website' => ['nullable', 'prohibited'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'name.required' => __('requests.contact.name_required'),
            'name.max' => __('requests.contact.name_max', ['max' => self::NAME_MAX]),
            'email.required' => __('requests.contact.email_required'),
            'email.email' => __('requests.contact.email_invalid'),
            'email.max' => __('requests.contact.email_max', ['max' => self::EMAIL_MAX]),
            'message.required' => __('requests.contact.message_required'),
            'message.max' => __('requests.contact.message_max', ['max' => self::MESSAGE_MAX]),
            'website.prohibited' => __('requests.contact.website_prohibited'),
        ];
    }
}
