<?php

namespace App\Domains\Settings\Http\Requests\Admin;

use App\Domains\Media\Enums\MediaType;
use App\Support\TipTap\TipTapSchema;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;
use InvalidArgumentException;

class UpdateSiteSettingsRequest extends FormRequest
{
    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if ($this->input('group') !== 'security') {
                return;
            }

            $mailer = (string) config('mail.default', 'log');
            $mailUnconfigured = in_array(strtolower($mailer), ['log', 'array'], true);
            if (strtolower($mailer) === 'smtp') {
                $host = trim((string) config('mail.mailers.smtp.host', ''));
                $from = trim((string) config('mail.from.address', ''));
                $mailUnconfigured = $mailUnconfigured
                    || $host === ''
                    || $from === ''
                    || str_contains(strtolower($from), 'example');
            }

            $security = $this->input('settings.security');
            if ($mailUnconfigured
                && is_array($security)
                && (filter_var($security['reader_registration_2fa'] ?? false, FILTER_VALIDATE_BOOLEAN)
                    || filter_var($security['reader_login_2fa'] ?? false, FILTER_VALIDATE_BOOLEAN))) {
                $validator->errors()->add(
                    'settings.security.reader_registration_2fa',
                    'রিডার যাচাই কোড চালু করতে একটি বাস্তব মেইল ড্রাইভার কনফিগার করুন।',
                );
            }
        });
    }

    /**
     * @return array<string, list<string|\Closure>>
     */
    public function rules(): array
    {
        $group = $this->input('group');
        $groupRules = match ($group) {
            'site' => [
                'settings.site' => ['required', 'array'],
                'settings.site.name' => ['required', 'string', 'max:150'],
                'settings.site.tagline' => ['present', 'nullable', 'string', 'max:255'],
                'settings.site.logo_media_id' => [
                    'present',
                    'nullable',
                    'integer',
                    Rule::exists('media', 'id')
                        ->where('media_type', MediaType::Image->value)
                        ->whereNull('deleted_at'),
                ],
            ],
            'contact' => [
                'settings.contact' => ['required', 'array'],
                'settings.contact.address' => ['present', 'nullable', 'string', 'max:500'],
                'settings.contact.phone' => ['present', 'nullable', 'string', 'max:50'],
                'settings.contact.email' => ['present', 'nullable', 'email:rfc', 'max:191'],
            ],
            'social' => [
                'settings.social' => ['required', 'array'],
                'settings.social.facebook' => ['present', 'nullable', 'url', 'max:255'],
                'settings.social.youtube' => ['present', 'nullable', 'url', 'max:255'],
                'settings.social.x' => ['present', 'nullable', 'url', 'max:255'],
            ],
            'seo' => [
                'settings.seo' => ['required', 'array'],
                'settings.seo.default_meta_description' => ['present', 'nullable', 'string', 'max:320'],
                'settings.seo.robots_rules' => ['present', 'nullable', 'string', 'max:5000'],
            ],
            'uploads' => [
                'settings.uploads' => ['required', 'array'],
                'settings.uploads.max_image_mb' => ['required', 'integer', 'between:1,1024'],
                'settings.uploads.max_video_mb' => ['required', 'integer', 'between:1,4096'],
            ],
            'comments' => [
                'settings.comments' => ['required', 'array'],
                'settings.comments.enabled' => ['required', 'boolean'],
            ],
            'display' => [
                'settings.display' => ['required', 'array'],
                'settings.display.numerals' => ['required', 'in:bn,en'],
                'settings.display.secondary_calendar' => ['required', 'boolean'],
            ],
            'security' => [
                'settings.security' => ['required', 'array'],
                'settings.security.staff_login_2fa' => ['required', 'in:off,optional,required'],
                'settings.security.reader_registration_2fa' => ['required', 'boolean'],
                'settings.security.reader_login_2fa' => ['required', 'boolean'],
                'settings.security.otp_expiry_minutes' => ['required', 'integer', 'between:3,30'],
                'settings.security.otp_max_attempts' => ['required', 'integer', 'between:3,10'],
                'settings.security.otp_resend_seconds' => ['required', 'integer', 'between:30,300'],
            ],
            'pages' => [
                'settings.pages' => ['required', 'array'],
                'settings.pages.about' => ['required', 'array'],
                'settings.pages.contact' => ['required', 'array'],
                'settings.pages.editorial_policy' => ['required', 'array'],
                'settings.pages.privacy_policy' => ['required', 'array'],
                'settings.pages.*.title' => ['present', 'nullable', 'string', 'max:150'],
                'settings.pages.*.body' => [
                    'present',
                    'nullable',
                    function (string $attribute, mixed $value, \Closure $fail): void {
                        if ($value === null) {
                            return;
                        }

                        if (! is_array($value)) {
                            $fail('পৃষ্ঠার লেখা সঠিক ফরম্যাটে নেই।');

                            return;
                        }

                        try {
                            app(TipTapSchema::class)->validate($value);
                        } catch (InvalidArgumentException) {
                            $fail('পৃষ্ঠার লেখায় অসমর্থিত বা অনিরাপদ কনটেন্ট রয়েছে।');
                        }
                    },
                ],
            ],
            default => [],
        };

        return [
            'group' => ['required', 'string', 'in:site,contact,social,seo,uploads,comments,display,pages,security'],
            'settings' => ['required', 'array'],
            ...$groupRules,
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'settings.site.name.required' => 'সাইটের নাম লিখুন।',
            'settings.contact.email.email' => 'সঠিক যোগাযোগ ইমেইল লিখুন।',
            'settings.uploads.*.integer' => 'ফাইলের আকার পূর্ণসংখ্যায় লিখুন।',
            'settings.display.numerals.in' => 'বাংলা বা ইংরেজি অঙ্ক নির্বাচন করুন।',
            'settings.pages.*.body.array' => 'পৃষ্ঠার লেখা সঠিক ফরম্যাটে নেই।',
        ];
    }
}
