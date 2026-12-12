<?php

namespace App\Domains\Editorial\Services;

use App\Domains\Editorial\Models\Article;
use App\Domains\Settings\Services\PublicSiteSettings;
use Illuminate\Pagination\LengthAwarePaginator;

class PublicListingPage
{
    public function __construct(
        private readonly PublicSiteSettings $siteSettings,
        private readonly PublicArticleListings $articleListings,
    ) {}

    /**
     * @param  LengthAwarePaginator<int, Article>  $articles
     * @param  array<string, mixed>  $extra
     * @return array<string, mixed>
     */
    public function props(
        string $title,
        string $description,
        string $canonical,
        LengthAwarePaginator $articles,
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
            'articles' => $this->articleListings->toPayload($articles),
            ...$extra,
        ];
    }
}
