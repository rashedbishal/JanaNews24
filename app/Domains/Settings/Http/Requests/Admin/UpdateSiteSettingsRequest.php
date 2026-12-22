<?php

namespace App\Domains\Settings\Http\Requests\Admin;

use App\Domains\Media\Enums\MediaType;
use App\Support\TipTap\TipTapSchema;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use InvalidArgumentException;

class UpdateSiteSettingsRequest extends FormRequest
{
    /**
     * @return array<string, list<string|\Closure>>
     */
    public function rules(): array
    {
        $group = $this->input('group');
        $groupRules = match ($group) {
            'site' => [
                'settings.site' => ['required', 'array'],
                'settings.site.name' => ['required', 'string', 'max:60'],
                'settings.site.tagline' => ['present', 'nullable', 'string', 'max:120'],
                'settings.site.logo_media_id' => [
                    'present',
                    'nullable',
                    'integer',
                    Rule::exists('media', 'id')
                        ->where('media_type', MediaType::Image->value)
                        ->whereNull('deleted_at'),
                ],
            ],
            'appearance' => [
                'settings.appearance' => ['required', 'array'],
                'settings.appearance.login_background_media_id' => [
                    'present',
                    'nullable',
                    'integer',
                    Rule::exists('media', 'id')
                        ->where('media_type', MediaType::Image->value)
                        ->whereNull('deleted_at'),
                ],
                'settings.appearance.login_background_focal_x' => [
                    'required',
                    'numeric',
                    'min:0',
                    'max:100',
                ],
                'settings.appearance.login_background_focal_y' => [
                    'required',
                    'numeric',
                    'min:0',
                    'max:100',
                ],
                'settings.appearance.login_background_zoom' => [
                    'required',
                    'numeric',
                    'min:1',
                    'max:3',
                ],
            ],
            'contact' => [
                'settings.contact' => ['required', 'array'],
                'settings.contact.address' => ['present', 'nullable', 'string', 'max:250'],
                'settings.contact.phone' => ['present', 'nullable', 'string', 'max:30'],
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
                'settings.seo.default_meta_description' => ['present', 'nullable', 'string', 'max:160'],
                'settings.seo.robots_rules' => ['present', 'nullable', 'string', 'max:5000'],
            ],
            'uploads' => [
                'settings.uploads' => ['required', 'array'],
                'settings.uploads.max_image_mb' => [
                    'required',
                    'integer',
                    'min:1',
                    'max:'.(int) config('media.absolute_max_image_mb'),
                ],
                'settings.uploads.max_video_mb' => [
                    'required',
                    'integer',
                    'min:1',
                    'max:'.(int) config('media.absolute_max_video_mb'),
                ],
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
            'pages' => [
                'settings.pages' => ['required', 'array'],
                'settings.pages.about' => ['required', 'array'],
                'settings.pages.contact' => ['required', 'array'],
                'settings.pages.editorial_policy' => ['required', 'array'],
                'settings.pages.privacy_policy' => ['required', 'array'],
                'settings.pages.*.title' => ['present', 'nullable', 'string', 'max:100'],
                'settings.pages.*.body' => [
                    'present',
                    'nullable',
                    function (string $attribute, mixed $value, \Closure $fail): void {
                        if ($value === null) {
                            return;
                        }

                        if (! is_array($value)) {
                            $fail(__('requests.site_settings.page_body_invalid'));

                            return;
                        }

                        try {
                            app(TipTapSchema::class)->validate($value);
                        } catch (InvalidArgumentException) {
                            $fail(__('requests.site_settings.page_body_unsafe'));
                        }
                    },
                ],
            ],
            default => [],
        };

        return [
            'group' => ['required', 'string', 'in:site,contact,social,seo,uploads,comments,display,pages,appearance'],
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
            'settings.site.name.required' => __('requests.site_settings.site_name_required'),
            'settings.contact.email.email' => __('requests.site_settings.contact_email_invalid'),
            'settings.uploads.*.integer' => __('requests.site_settings.upload_size_integer'),
            'settings.display.numerals.in' => __('requests.site_settings.numerals_invalid'),
            'settings.pages.*.body.array' => __('requests.site_settings.page_body_invalid'),
        ];
    }
}
