<?php

namespace App\Domains\Settings\Services;

use App\Domains\Media\Models\Media;
use App\Domains\Settings\Models\SiteSetting;
use App\Support\Bangla\BanglaFormatter;
use Illuminate\Support\Facades\Route;

class PublicSiteSettings
{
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
     *     day_periods: list<array{label: string, start: string, end: string}>,
     *     server_time: string
     * }
     */
    public function get(): array
    {
        $settings = SiteSetting::query()
            ->whereIn('setting_key', [
                'site.name',
                'site.tagline',
                'site.logo_media_id',
                'social',
                'seo.default_meta_description',
                'display.secondary_calendar',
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
                : 'বাংলাদেশ ও বিশ্বের সর্বশেষ সংবাদ, রাজনীতি, অর্থনীতি, খেলাধুলা, বিনোদন ও গুরুত্বপূর্ণ খবর পড়ুন JanaNews24-এ।',
            'secondary_calendar' => filter_var($settings['display.secondary_calendar'] ?? false, FILTER_VALIDATE_BOOLEAN),
            'day_periods' => app(BanglaFormatter::class)->dayPeriods(),
            'server_time' => now()->toIso8601String(),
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
            'facebook' => 'ফেসবুক',
            'youtube' => 'ইউটিউব',
            'x' => 'এক্স',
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
            ['route' => 'public.about', 'label' => 'আমাদের সম্পর্কে'],
            ['route' => 'public.editorial-policy', 'label' => 'সম্পাদকীয় নীতিমালা'],
            ['route' => 'public.privacy-policy', 'label' => 'গোপনীয়তা নীতি'],
            ['route' => 'public.contact', 'label' => 'যোগাযোগ'],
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
