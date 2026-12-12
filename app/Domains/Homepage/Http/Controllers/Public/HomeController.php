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
                    '@graph' => [
                        [
                            '@type' => 'Organization',
                            '@id' => $canonical.'#organization',
                            'name' => $site['name'],
                            'url' => $canonical,
                            'logo' => [
                                '@type' => 'ImageObject',
                                'url' => $site['logo_url'],
                            ],
                            'sameAs' => array_column($site['social_links'], 'href'),
                        ],
                        [
                            '@type' => 'WebSite',
                            '@id' => $canonical.'#website',
                            'name' => $site['name'],
                            'url' => $canonical,
                            'inLanguage' => 'bn-BD',
                            'publisher' => ['@id' => $canonical.'#organization'],
                            'potentialAction' => [
                                '@type' => 'SearchAction',
                                'target' => [
                                    '@type' => 'EntryPoint',
                                    'urlTemplate' => route('public.search').'?q={search_term_string}',
                                ],
                                'query-input' => 'required name=search_term_string',
                            ],
                        ],
                    ],
                ],
            ],
            'sections' => $this->homepageBuilder->build(),
        ]);
    }
}
