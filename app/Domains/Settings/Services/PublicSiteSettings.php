<?php

namespace App\Domains\Settings\Services;

use App\Domains\Media\Models\Media;
use App\Domains\Settings\Models\SiteSetting;
use App\Support\Bangla\BanglaFormatter;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Route;

class PublicSiteSettings
{
    public const CACHE_KEY = 'public-site-settings:v1';

    /**
     * @return array{
     *     name: string,
     *     tagline: string,
     *     logo_url: string|null,
     *     home_url: string,
     *     social_links: list<array{label: string, href: string}>,
     *     footer_links: list<array{label: string, href: string}>,
     *     default_meta_description: string,
     *     secondary_calendar: bool,
     *     numerals: 'bn'|'en',
     *     day_periods: list<array{label: string, start: string, end: string}>,
     *     server_time: string
     * }
     */
    public function get(): array
    {
        $settings = Cache::remember(
            self::CACHE_KEY,
            now()->addHour(),
            fn (): array => $this->build(),
        );

        return [...$settings, 'server_time' => now()->toIso8601String()];
    }

    /**
     * @return array{
     *     name: string,
     *     tagline: string,
     *     logo_url: string|null,
     *     home_url: string,
     *     social_links: list<array{label: string, href: string}>,
     *     footer_links: list<array{label: string, href: string}>,
     *     default_meta_description: string,
     *     secondary_calendar: bool,
     *     numerals: 'bn'|'en',
     *     day_periods: list<array{label: string, start: string, end: string}>
     * }
     */
    private function build(): array
    {
        $settings = SiteSetting::query()
            ->whereIn('setting_key', [
                'site.name',
                'site.tagline',
                'site.logo_media_id',
                'social',
                'seo.default_meta_description',
                'display.secondary_calendar',
                'display.numerals',
            ])
            ->get(['setting_key', 'setting_value'])
            ->mapWithKeys(static fn (SiteSetting $setting): array => [
                $setting->setting_key => $setting->setting_value,
            ])
            ->all();

        $name = $this->stringValue($settings['site.name'] ?? null) ?: (string) config('app.name');
        $logoUrl = null;
        $logoMediaId = $settings['site.logo_media_id'] ?? null;

        if (is_numeric($logoMediaId)) {
            $media = Media::query()->whereKey((int) $logoMediaId)->first();

            if ($media instanceof Media) {
                $logoUrl = $media->url;
            }
        }

        return [
            'name' => $name,
            'tagline' => $this->stringValue($settings['site.tagline'] ?? null),
            'logo_url' => $logoUrl,
            'home_url' => Route::has('public.home') ? route('public.home', [], false) : '/',
            'social_links' => $this->socialLinks($settings['social'] ?? null),
            'footer_links' => $this->footerLinks(),
            'default_meta_description' => array_key_exists('seo.default_meta_description', $settings)
                ? $this->stringValue($settings['seo.default_meta_description'])
                : __('public.default_meta_description'),
            'secondary_calendar' => filter_var($settings['display.secondary_calendar'] ?? false, FILTER_VALIDATE_BOOLEAN),
            'numerals' => ($settings['display.numerals'] ?? null) === 'en' ? 'en' : 'bn',
            'day_periods' => app(BanglaFormatter::class)->dayPeriods(),
        ];
    }

    /**
     * @return list<array{label: string, href: string}>
     */
    private function socialLinks(mixed $value): array
    {
        if (! is_array($value)) {
            return [];
        }

        $labels = [
            'facebook' => __('public.social.facebook'),
            'youtube' => __('public.social.youtube'),
            'x' => __('public.social.x'),
        ];
        $links = [];

        foreach ($labels as $key => $label) {
            $url = $value[$key] ?? null;

            if (is_string($url) && filter_var($url, FILTER_VALIDATE_URL) && str_starts_with($url, 'https://')) {
                $links[] = ['label' => $label, 'href' => $url];
            }
        }

        return $links;
    }

    /**
     * @return list<array{label: string, href: string}>
     */
    private function footerLinks(): array
    {
        $pages = [
            ['route' => 'public.about', 'label' => __('public.pages.about')],
            ['route' => 'public.editorial-policy', 'label' => __('public.pages.editorial_policy')],
            ['route' => 'public.privacy-policy', 'label' => __('public.pages.privacy_policy')],
            ['route' => 'public.contact', 'label' => __('public.pages.contact')],
        ];

        if (! Route::has('public.about')) {
            return [];
        }

        return array_map(
            static fn (array $page): array => [
                'label' => $page['label'],
                'href' => route($page['route'], [], false),
            ],
            $pages,
        );
    }

    private function stringValue(mixed $value): string
    {
        return is_string($value) ? trim($value) : '';
    }
}
