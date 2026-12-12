<?php

namespace App\Domains\Settings\Http\Controllers\Public;

use App\Domains\Settings\Models\SiteSetting;
use App\Domains\Settings\Services\PublicSiteSettings;
use Inertia\Inertia;
use Inertia\Response;

class PublicPageController
{
    private const PAGES = [
        'about' => ['setting' => 'pages.about', 'label' => 'আমাদের সম্পর্কে'],
        'editorial-policy' => ['setting' => 'pages.editorial_policy', 'label' => 'সম্পাদকীয় নীতিমালা'],
        'privacy-policy' => ['setting' => 'pages.privacy_policy', 'label' => 'গোপনীয়তা নীতি'],
        'contact' => ['setting' => 'pages.contact', 'label' => 'যোগাযোগ'],
    ];

    public function show(string $page, PublicSiteSettings $siteSettings): Response
    {
        $pageDefinition = self::PAGES[$page] ?? null;

        if ($pageDefinition === null) {
            abort(404);
        }

        $setting = SiteSetting::query()
            ->where('setting_key', $pageDefinition['setting'])
            ->first()
            ?->setting_value;
        $setting = is_array($setting) ? $setting : [];
        $title = is_string($setting['title'] ?? null) && trim($setting['title']) !== ''
            ? $setting['title']
            : $pageDefinition['label'];
        $body = is_string($setting['body'] ?? null) ? $setting['body'] : '';
        $site = $siteSettings->get();
        $canonical = route('public.pages.show', ['page' => $page]);

        return Inertia::render('public/static-page', [
            'page' => [
                'title' => $title,
                'body' => $body,
            ],
            'seo' => [
                'title' => $title,
                'site_name' => $site['name'],
                'description' => $body !== '' ? mb_substr(strip_tags($body), 0, 300) : $site['default_meta_description'],
                'canonical' => $canonical,
                'type' => 'website',
                'image' => $site['logo_url'],
                'json_ld' => [
                    '@context' => 'https://schema.org',
                    '@type' => 'WebPage',
                    'name' => $title,
                    'url' => $canonical,
                    'inLanguage' => 'bn-BD',
                ],
            ],
        ]);
    }
}
