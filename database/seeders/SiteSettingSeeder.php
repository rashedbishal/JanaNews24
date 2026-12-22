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
        'appearance.login_background_media_id' => null,
        'appearance.login_background_focal_x' => 30,
        'appearance.login_background_focal_y' => 70,
        'appearance.login_background_zoom' => 1,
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
