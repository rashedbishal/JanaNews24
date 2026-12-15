<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use JsonException;

class SiteSettingSeeder extends Seeder
{
    /**
     * @var array<string, mixed>
     */
    private const SETTINGS = [
        'site.name' => 'JanaNews24',
        'site.tagline' => '',
        'site.logo_media_id' => null,
        'contact' => [
            'address' => '',
            'phone' => '',
            'email' => '',
        ],
        'social' => [
            'facebook' => '',
            'youtube' => '',
            'x' => '',
        ],
        'seo.default_meta_description' => '',
        'robots.rules' => [
            'User-agent: *',
            'Allow: /',
        ],
        'uploads.max_image_mb' => 10,
        'uploads.max_video_mb' => 200,
        'comments.enabled' => true,
        'display.numerals' => 'bn',
        'display.secondary_calendar' => false,
        'security.staff_login_2fa' => 'optional',
        'security.reader_registration_2fa' => false,
        'security.reader_login_2fa' => false,
        'security.otp_expiry_minutes' => 10,
        'security.otp_max_attempts' => 5,
        'security.otp_resend_seconds' => 60,
        'display.day_periods' => [
            ['label' => 'ভোর', 'start' => '04:00', 'end' => '05:59'],
            ['label' => 'সকাল', 'start' => '06:00', 'end' => '11:59'],
            ['label' => 'দুপুর', 'start' => '12:00', 'end' => '14:59'],
            ['label' => 'বিকেল', 'start' => '15:00', 'end' => '17:59'],
            ['label' => 'সন্ধ্যা', 'start' => '18:00', 'end' => '19:59'],
            ['label' => 'রাত', 'start' => '20:00', 'end' => '03:59'],
        ],
        'pages.about' => ['title' => '', 'body' => ''],
        'pages.privacy_policy' => ['title' => '', 'body' => ''],
        'pages.editorial_policy' => ['title' => '', 'body' => ''],
        'pages.contact' => ['title' => '', 'body' => ''],
    ];

    public function run(): void
    {
        foreach (self::SETTINGS as $key => $value) {
            try {
                $settingValue = json_encode($value, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
            } catch (JsonException $exception) {
                throw new JsonException("Could not encode site setting [{$key}].", previous: $exception);
            }

            DB::table('site_settings')->updateOrInsert(
                ['setting_key' => $key],
                [
                    'setting_value' => $settingValue,
                    'description' => null,
                    'updated_by' => null,
                    'updated_at' => now(),
                ],
            );
        }
    }
}
