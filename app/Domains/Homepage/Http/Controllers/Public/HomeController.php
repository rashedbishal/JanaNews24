<?php

namespace App\Domains\Homepage\Http\Controllers\Public;

use App\Domains\Homepage\Services\HomepageBuilder;
use App\Domains\Settings\Services\PublicSiteSettings;
use Inertia\Inertia;
use Inertia\Response;

class HomeController
{
    public function __construct(
        private readonly HomepageBuilder $homepageBuilder,
        private readonly PublicSiteSettings $siteSettings,
    ) {}

    public function __invoke(): Response
    {
        $site = $this->siteSettings->get();
        $canonical = route('public.home');

        return Inertia::render('public/home', [
            'seo' => [
                'title' => 'প্রচ্ছদ',
                'site_name' => $site['name'],
                'description' => $site['default_meta_description'],
                'canonical' => $canonical,
                'type' => 'website',
                'image' => $site['logo_url'],
                'json_ld' => [
                    '@context' => 'https://schema.org',
                    '@type' => 'WebSite',
                    'name' => $site['name'],
                    'url' => $canonical,
                    'inLanguage' => 'bn-BD',
                ],
            ],
            'sections' => $this->homepageBuilder->build(),
        ]);
    }
}
