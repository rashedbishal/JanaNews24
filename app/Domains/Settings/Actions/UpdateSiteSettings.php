<?php

namespace App\Domains\Settings\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Identity\Models\User;
use App\Domains\Settings\Models\SiteSetting;
use App\Domains\Settings\Support\SiteSettingValues;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class UpdateSiteSettings
{
    /**
     * @param  array<string, mixed>  $settings
     */
    public function handle(string $group, array $settings, User $user): bool
    {
        $values = $this->valuesForGroup($group, $settings);

        return DB::transaction(function () use ($values, $user): bool {
            $oldValues = [];
            $newValues = [];

            foreach ($values as $key => $value) {
                $setting = SiteSetting::query()->where('setting_key', $key)->lockForUpdate()->first();
                $oldValue = $setting?->setting_value;

                if ($oldValue === $value) {
                    continue;
                }

                $oldValues[$key] = $oldValue;
                $newValues[$key] = $value;
                $setting ??= new SiteSetting(['setting_key' => $key]);
                $setting->fill(['updated_by' => $user->getKey()]);
                $setting->setJsonValue($value);
                $setting->save();
            }

            if ($newValues === []) {
                return false;
            }

            app(AuditLogger::class)->log('settings.updated', 'site_settings', $oldValues, $newValues);
            Cache::forget('nav:main');
            Cache::forget('security:staff-login-mode');

            return true;
        });
    }

    /**
     * @param  array<string, mixed>  $settings
     * @return array<string, mixed>
     */
    private function valuesForGroup(string $group, array $settings): array
    {
        return match ($group) {
            'site' => [
                'site.name' => SiteSettingValues::normalize('site.name', $settings['site']['name'] ?? null),
                'site.tagline' => SiteSettingValues::normalize('site.tagline', $settings['site']['tagline'] ?? null),
                'site.logo_media_id' => SiteSettingValues::normalize(
                    'site.logo_media_id',
                    $settings['site']['logo_media_id'] ?? null,
                ),
            ],
            'contact' => ['contact' => SiteSettingValues::normalize('contact', $settings['contact'] ?? null)],
            'social' => ['social' => SiteSettingValues::normalize('social', $settings['social'] ?? null)],
            'seo' => [
                'seo.default_meta_description' => SiteSettingValues::normalize(
                    'seo.default_meta_description',
                    $settings['seo']['default_meta_description'] ?? null,
                ),
                'robots.rules' => SiteSettingValues::normalize('robots.rules', array_values(array_filter(
                    array_map(
                        'trim',
                        preg_split('/\R/u', is_string($settings['seo']['robots_rules'] ?? null)
                            ? $settings['seo']['robots_rules']
                            : '') ?: [],
                    ),
                    static fn (string $rule): bool => $rule !== '',
                ))),
            ],
            'uploads' => [
                'uploads.max_image_mb' => SiteSettingValues::normalize(
                    'uploads.max_image_mb',
                    $settings['uploads']['max_image_mb'] ?? null,
                ),
                'uploads.max_video_mb' => SiteSettingValues::normalize(
                    'uploads.max_video_mb',
                    $settings['uploads']['max_video_mb'] ?? null,
                ),
            ],
            'comments' => [
                'comments.enabled' => SiteSettingValues::normalize(
                    'comments.enabled',
                    $settings['comments']['enabled'] ?? null,
                ),
            ],
            'display' => [
                'display.numerals' => SiteSettingValues::normalize(
                    'display.numerals',
                    $settings['display']['numerals'] ?? null,
                ),
                'display.secondary_calendar' => SiteSettingValues::normalize(
                    'display.secondary_calendar',
                    $settings['display']['secondary_calendar'] ?? null,
                ),
            ],
            'security' => [
                'security.staff_login_2fa' => SiteSettingValues::normalize(
                    'security.staff_login_2fa',
                    $settings['security']['staff_login_2fa'] ?? null,
                ),
                'security.reader_registration_2fa' => SiteSettingValues::normalize(
                    'security.reader_registration_2fa',
                    $settings['security']['reader_registration_2fa'] ?? null,
                ),
                'security.reader_login_2fa' => SiteSettingValues::normalize(
                    'security.reader_login_2fa',
                    $settings['security']['reader_login_2fa'] ?? null,
                ),
                'security.otp_expiry_minutes' => SiteSettingValues::normalize(
                    'security.otp_expiry_minutes',
                    $settings['security']['otp_expiry_minutes'] ?? null,
                ),
                'security.otp_max_attempts' => SiteSettingValues::normalize(
                    'security.otp_max_attempts',
                    $settings['security']['otp_max_attempts'] ?? null,
                ),
                'security.otp_resend_seconds' => SiteSettingValues::normalize(
                    'security.otp_resend_seconds',
                    $settings['security']['otp_resend_seconds'] ?? null,
                ),
            ],
            'pages' => [
                'pages.about' => SiteSettingValues::normalize('pages.about', $settings['pages']['about'] ?? null),
                'pages.contact' => SiteSettingValues::normalize('pages.contact', $settings['pages']['contact'] ?? null),
                'pages.editorial_policy' => SiteSettingValues::normalize(
                    'pages.editorial_policy',
                    $settings['pages']['editorial_policy'] ?? null,
                ),
                'pages.privacy_policy' => SiteSettingValues::normalize(
                    'pages.privacy_policy',
                    $settings['pages']['privacy_policy'] ?? null,
                ),
            ],
            default => throw new InvalidArgumentException("Unsupported settings group [{$group}]."),
        };
    }
}
