<?php

namespace App\Domains\BreakingNews\Http\Controllers\Public;

use App\Domains\BreakingNews\Services\BreakingNewsBuilder;
use App\Domains\Settings\Services\PublicSiteSettings;
use Inertia\Inertia;
use Inertia\Response;

class BreakingController
{
    public function __construct(
        private readonly BreakingNewsBuilder $breakingNewsBuilder,
        private readonly PublicSiteSettings $siteSettings,
    ) {}

    public function __invoke(): Response
    {
        $site = $this->siteSettings->get();
        $canonical = route('public.breaking');

        return Inertia::render('public/breaking', [
            'seo' => [
                'title' => __('public.breaking_title'),
                'site_name' => $site['name'],
                'description' => __('public.descriptions.breaking'),
                'canonical' => $canonical,
                'type' => 'website',
                'image' => $site['logo_url'],
                'json_ld' => [
                    '@context' => 'https://schema.org',
                    '@type' => 'CollectionPage',
                    'name' => __('public.breaking_title'),
                    'url' => $canonical,
                    'inLanguage' => 'bn-BD',
                ],
            ],
            'items' => $this->breakingNewsBuilder->build(),
        ]);
    }
}
