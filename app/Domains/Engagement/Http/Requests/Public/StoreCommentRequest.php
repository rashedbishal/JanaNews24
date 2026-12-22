<?php

namespace App\Domains\Engagement\Http\Requests\Public;

use App\Domains\Readers\Models\Reader;
use Illuminate\Foundation\Http\FormRequest;

class StoreCommentRequest extends FormRequest
{
    public const BODY_MAX = 1500;

    public const GUEST_NAME_MAX = 150;

    public const GUEST_EMAIL_MAX = 191;

    /**
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        $reader = $this->user('reader');
        $isVerifiedReader = $reader instanceof Reader && $reader->hasVerifiedEmail();

        return [
            'body' => ['required', 'string', 'min:1', 'max:'.self::BODY_MAX],
            'parent_id' => ['nullable', 'integer', 'exists:comments,id'],
            'website' => ['nullable', 'prohibited'],
            'name' => $isVerifiedReader
                ? ['prohibited']
                : ['required', 'string', 'max:'.self::GUEST_NAME_MAX],
            'email' => $isVerifiedReader
                ? ['prohibited']
                : ['required', 'email:rfc', 'max:'.self::GUEST_EMAIL_MAX],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'body.required' => __('requests.comment.body_required'),
            'body.max' => __('requests.comment.body_max', ['max' => self::BODY_MAX]),
            'parent_id.exists' => __('requests.comment.parent_not_found'),
            'website.prohibited' => __('requests.comment.website_prohibited'),
            'name.required' => __('requests.comment.name_required'),
            'name.max' => __('requests.comment.name_max', ['max' => self::GUEST_NAME_MAX]),
            'email.required' => __('requests.comment.email_required'),
            'email.email' => __('requests.comment.email_invalid'),
            'email.max' => __('requests.comment.email_max', ['max' => self::GUEST_EMAIL_MAX]),
        ];
    }
}
