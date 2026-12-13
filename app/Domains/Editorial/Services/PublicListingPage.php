<?php

namespace App\Domains\Editorial\Services;

use App\Domains\Settings\Services\PublicSiteSettings;

class PublicListingPage
{
    public function __construct(private readonly PublicSiteSettings $siteSettings) {}

    /**
     * @param  array<string, mixed>  $articles
     * @param  array<string, mixed>  $extra
     * @return array<string, mixed>
     */
    public function props(
        string $title,
        string $description,
        string $canonical,
        array $articles,
        array $extra = [],
    ): array {
        $site = $this->siteSettings->get();

        return [
            'title' => $title,
            'description' => $description,
            'seo' => [
                'title' => $title,
                'site_name' => $site['name'],
                'description' => $description,
                'canonical' => $canonical,
                'type' => 'website',
                'image' => $site['logo_url'],
                'json_ld' => [
                    '@context' => 'https://schema.org',
                    '@type' => 'CollectionPage',
                    'name' => $title,
                    'description' => $description,
                    'url' => $canonical,
                    'inLanguage' => 'bn-BD',
                ],
            ],
            'articles' => $articles,
            ...$extra,
        ];
    }
}
