<?php

namespace App\Domains\Settings\Http\Controllers\Admin;

use App\Domains\Identity\Models\User;
use App\Domains\Settings\Actions\UpdateSiteSettings;
use App\Domains\Settings\Http\Requests\Admin\UpdateSiteSettingsRequest;
use App\Domains\Settings\Models\SiteSetting;
use App\Domains\Settings\Support\SecuritySettings;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SiteSettingController
{
    public function index(Request $request): Response
    {
        $settings = SiteSetting::query()
            ->get(['setting_key', 'setting_value'])
            ->mapWithKeys(static fn (SiteSetting $setting): array => [
                $setting->setting_key => $setting->setting_value,
            ])
            ->all();

        return Inertia::render('admin/settings/index', [
            'mailConfigured' => $this->mailConfigured(),
            'settings' => [
                'site' => [
                    'name' => $this->stringValue($settings['site.name'] ?? null, (string) config('app.name')),
                    'tagline' => $this->stringValue($settings['site.tagline'] ?? null),
                    'logo_media_id' => is_numeric($settings['site.logo_media_id'] ?? null)
                        ? (int) $settings['site.logo_media_id']
                        : null,
                ],
                'contact' => $this->arrayValue($settings['contact'] ?? null, [
                    'address' => '',
                    'phone' => '',
                    'email' => '',
                ]),
                'social' => $this->arrayValue($settings['social'] ?? null, [
                    'facebook' => '',
                    'youtube' => '',
                    'x' => '',
                ]),
                'seo' => [
                    'default_meta_description' => $this->stringValue($settings['seo.default_meta_description'] ?? null),
                    'robots_rules' => implode("\n", array_filter(
                        $this->stringList($settings['robots.rules'] ?? null),
                        static fn (string $rule): bool => ! str_starts_with(strtolower($rule), 'sitemap:'),
                    )),
                ],
                'uploads' => [
                    'max_image_mb' => $settings['uploads.max_image_mb'] ?? 10,
                    'max_video_mb' => $settings['uploads.max_video_mb'] ?? 200,
                ],
                'comments' => [
                    'enabled' => filter_var($settings['comments.enabled'] ?? true, FILTER_VALIDATE_BOOLEAN),
                ],
                'display' => [
                    'numerals' => $this->stringValue($settings['display.numerals'] ?? null, 'bn'),
                    'secondary_calendar' => filter_var(
                        $settings['display.secondary_calendar'] ?? false,
                        FILTER_VALIDATE_BOOLEAN,
                    ),
                ],
                'security' => [
                    'staff_login_2fa' => SecuritySettings::staffLoginMode(),
                    'reader_registration_2fa' => SecuritySettings::readerRegistrationEnabled(),
                    'reader_login_2fa' => SecuritySettings::readerLoginEnabled(),
                    'otp_expiry_minutes' => SecuritySettings::otpExpiryMinutes(),
                    'otp_max_attempts' => SecuritySettings::otpMaxAttempts(),
                    'otp_resend_seconds' => SecuritySettings::otpResendSeconds(),
                ],
                'pages' => [
                    'about' => $this->pageValue($settings['pages.about'] ?? null),
                    'contact' => $this->pageValue($settings['pages.contact'] ?? null),
                    'editorial_policy' => $this->pageValue($settings['pages.editorial_policy'] ?? null),
                    'privacy_policy' => $this->pageValue($settings['pages.privacy_policy'] ?? null),
                ],
            ],
        ]);
    }

    public function update(
        UpdateSiteSettingsRequest $request,
        UpdateSiteSettings $updateSiteSettings,
    ): RedirectResponse {
        $user = $request->user();
        abort_unless($user instanceof User, 403);

        $validated = $request->validated();
        $changed = $updateSiteSettings->handle(
            (string) $validated['group'],
            $validated['settings'],
            $user,
        );

        return to_route('admin.settings.index')
            ->with('success', $changed ? 'সাইট সেটিংস হালনাগাদ হয়েছে।' : 'কোনো পরিবর্তন পাওয়া যায়নি।');
    }

    /**
     * @return array{title: string, body: array<string, mixed>}
     */
    private function pageValue(mixed $value): array
    {
        $page = is_array($value) ? $value : [];
        $body = $page['body'] ?? null;

        if (is_string($body)) {
            $paragraphs = trim($body) === '' ? [] : (preg_split('/\R/u', $body) ?: []);
            $body = [
                'type' => 'doc',
                'content' => array_map(static fn (string $text): array => [
                    'type' => 'paragraph',
                    'content' => $text === '' ? [] : [['type' => 'text', 'text' => $text]],
                ], $paragraphs),
            ];
        }

        if (! is_array($body) || ($body['type'] ?? null) !== 'doc') {
            $body = ['type' => 'doc', 'content' => [['type' => 'paragraph']]];
        }

        return [
            'title' => $this->stringValue($page['title'] ?? null),
            'body' => $body,
        ];
    }

    /**
     * @param  array<string, string>  $defaults
     * @return array<string, string>
     */
    private function arrayValue(mixed $value, array $defaults): array
    {
        $values = is_array($value) ? $value : [];
        $result = [];

        foreach (array_keys($defaults) as $key) {
            $result[$key] = $this->stringValue($values[$key] ?? null);
        }

        return $result;
    }

    /**
     * @return list<string>
     */
    private function stringList(mixed $value): array
    {
        if (! is_array($value)) {
            return [];
        }

        return array_values(array_filter($value, 'is_string'));
    }

    private function stringValue(mixed $value, string $default = ''): string
    {
        return is_string($value) ? $value : $default;
    }

    private function mailConfigured(): bool
    {
        $mailer = strtolower((string) config('mail.default', 'log'));
        if (in_array($mailer, ['log', 'array'], true)) {
            return false;
        }

        if ($mailer === 'smtp') {
            $host = trim((string) config('mail.mailers.smtp.host', ''));
            $from = trim((string) config('mail.from.address', ''));

            return $host !== ''
                && $from !== ''
                && ! str_contains(strtolower($from), 'example');
        }

        return true;
    }
}
