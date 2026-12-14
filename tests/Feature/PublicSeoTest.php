<?php

use App\Domains\Contributors\Enums\ContributorType;
use App\Domains\Contributors\Models\Contributor;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Jobs\RefreshArticleSitemap;
use App\Domains\Editorial\Models\Article;
use App\Domains\Media\Models\Media;
use App\Domains\Settings\Models\SiteSetting;
use App\Domains\Settings\Services\PublicSeoCache;
use App\Domains\Taxonomy\Enums\CategoryKind;
use App\Domains\Taxonomy\Models\Category;
use Illuminate\Support\Facades\Cache;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function (): void {
    Cache::flush();
});

function parseSeoXml(string $content): SimpleXMLElement
{
    $xml = simplexml_load_string($content, SimpleXMLElement::class, LIBXML_NONET);

    expect($xml)->toBeInstanceOf(SimpleXMLElement::class);

    return $xml;
}

function assertSitemapSchema(SimpleXMLElement $xml): void
{
    $document = new DOMDocument;
    $document->loadXML($xml->asXML() ?: '', LIBXML_NONET);

    expect($document->schemaValidate(base_path('tests/Fixtures/sitemap-test.xsd')))->toBeTrue();
}

it('serves sitemap index and XML sitemaps containing only public destination URLs', function (): void {
    $category = Category::factory()->create([
        'name' => 'জাতীয়',
        'slug' => 'national-seo',
        'kind' => CategoryKind::Editorial,
        'is_active' => true,
    ]);
    $hiddenCategory = Category::factory()->create([
        'slug' => 'inactive-seo',
        'kind' => CategoryKind::Editorial,
        'is_active' => false,
    ]);
    $contributor = Contributor::factory()->create(['slug' => 'seo-reporter']);
    $article = Article::factory()->create([
        'category_id' => $category->getKey(),
        'slug' => 'public-seo-story',
        'title' => 'প্রকাশিত সংবাদ',
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);
    Article::factory()->create([
        'slug' => 'draft-seo-story',
        'status' => ArticleStatus::Archived,
    ]);

    $index = parseSeoXml($this->get(route('public.sitemap.index'))
        ->assertOk()
        ->assertHeader('Content-Type', 'application/xml; charset=UTF-8')
        ->getContent());
    assertSitemapSchema($index);
    $index->registerXPathNamespace('sm', 'http://www.sitemaps.org/schemas/sitemap/0.9');
    $indexLocations = array_map(
        static fn (SimpleXMLElement $node): string => (string) $node,
        $index->xpath('/sm:sitemapindex/sm:sitemap/sm:loc') ?: [],
    );

    expect($index->getName())->toBe('sitemapindex')
        ->and($indexLocations)->toContain(
            route('public.sitemap.categories'),
            route('public.sitemap.contributors'),
            route('public.sitemap.news'),
            route('public.sitemap.articles', [
                'year' => now()->year,
                'month' => now()->format('m'),
            ]),
        );

    $articleSitemap = parseSeoXml($this->get(route('public.sitemap.articles', [
        'year' => now()->year,
        'month' => now()->format('m'),
    ]))->assertOk()->getContent());
    assertSitemapSchema($articleSitemap);
    $articleSitemap->registerXPathNamespace('sm', 'http://www.sitemaps.org/schemas/sitemap/0.9');
    $articleLocations = array_map(
        static fn (SimpleXMLElement $node): string => (string) $node,
        $articleSitemap->xpath('/sm:urlset/sm:url/sm:loc') ?: [],
    );

    expect($articleSitemap->getName())->toBe('urlset')
        ->and($articleLocations)->toBe([
            route('public.articles.show', ['id' => $article->getKey(), 'slug' => $article->slug]),
        ]);

    $categorySitemap = parseSeoXml($this->get(route('public.sitemap.categories'))->assertOk()->getContent());
    assertSitemapSchema($categorySitemap);
    expect($categorySitemap->asXML())->toContain(route('public.categories.show', ['slug' => $category->slug]))
        ->and($categorySitemap->asXML())->not->toContain($hiddenCategory->slug);

    $contributorSitemap = parseSeoXml($this->get(route('public.sitemap.contributors'))->assertOk()->getContent());
    assertSitemapSchema($contributorSitemap);
    expect($contributorSitemap->asXML())->toContain(
        route('public.contributors.show', ['slug' => $contributor->slug]),
    );
});

it('orders article sitemap URLs by public date and excludes internal updated_at from lastmod', function (): void {
    $olderDate = now()->subDays(2);
    $newerDate = now()->subDay();
    $older = Article::factory()->create([
        'slug' => 'older-public-date',
        'status' => ArticleStatus::Published,
        'published_at' => $olderDate,
        'content_updated_at' => null,
        'updated_at' => now(),
    ]);
    $newer = Article::factory()->create([
        'slug' => 'newer-public-date',
        'status' => ArticleStatus::Published,
        'published_at' => $newerDate,
        'content_updated_at' => $newerDate->copy()->addHours(2),
    ]);

    $xml = parseSeoXml($this->get(route('public.sitemap.articles', [
        'year' => $olderDate->year,
        'month' => $olderDate->format('m'),
    ]))->assertOk()->getContent());
    $xml->registerXPathNamespace('sm', 'http://www.sitemaps.org/schemas/sitemap/0.9');
    $entries = $xml->xpath('/sm:urlset/sm:url') ?: [];
    $locations = array_map(static fn (SimpleXMLElement $entry): string => (string) $entry->loc, $entries);
    $lastModified = array_map(static fn (SimpleXMLElement $entry): string => (string) $entry->lastmod, $entries);

    expect($locations)->toBe([
        route('public.articles.show', ['id' => $newer->getKey(), 'slug' => $newer->slug]),
        route('public.articles.show', ['id' => $older->getKey(), 'slug' => $older->slug]),
    ])->and($lastModified[0])->toBe($newer->content_updated_at?->toIso8601String())
        ->and($lastModified[1])->toBe($older->published_at?->toIso8601String());
});

it('limits the Google News sitemap to articles published in the last 48 hours', function (): void {
    $recent = Article::factory()->create([
        'title' => 'নতুন প্রকাশিত সংবাদ',
        'slug' => 'recent-news-sitemap',
        'status' => ArticleStatus::Published,
        'published_at' => now()->subHours(47),
    ]);
    Article::factory()->create([
        'title' => 'পুরোনো প্রকাশিত সংবাদ',
        'slug' => 'old-news-sitemap',
        'status' => ArticleStatus::Published,
        'published_at' => now()->subHours(49),
    ]);
    Article::factory()->create([
        'title' => 'ভবিষ্যতের সংবাদ',
        'slug' => 'future-news-sitemap',
        'status' => ArticleStatus::Published,
        'published_at' => now()->addHour(),
    ]);
    Article::factory()->create([
        'title' => 'খসড়া সংবাদ',
        'slug' => 'draft-news-sitemap',
        'status' => ArticleStatus::Archived,
        'published_at' => now()->subHour(),
    ]);

    $xml = parseSeoXml($this->get(route('public.sitemap.news'))->assertOk()->getContent());
    assertSitemapSchema($xml);
    $xml->registerXPathNamespace('news', 'http://www.google.com/schemas/sitemap-news/0.9');

    expect($xml->asXML())->toContain('JanaNews24')
        ->and($xml->asXML())->toContain('recent-news-sitemap')
        ->and($xml->asXML())->not->toContain('old-news-sitemap')
        ->and($xml->asXML())->not->toContain('future-news-sitemap')
        ->and($xml->asXML())->not->toContain('draft-news-sitemap')
        ->and((string) ($xml->xpath('//news:news/news:publication/news:language')[0] ?? ''))->toBe('bn');
});

it('serves RSS with the latest fifty items, full summaries and image enclosures', function (): void {
    $media = Media::factory()->create([
        'storage_path' => 'rss/cover.jpg',
        'file_size' => 4321,
        'mime_type' => 'image/jpeg',
    ]);

    $contributor = Contributor::factory()->create(['name' => 'RSS Reporter']);

    foreach (range(1, 51) as $index) {
        $article = Article::factory()->create([
            'title' => 'সংবাদ '.$index,
            'slug' => 'rss-story-'.$index,
            'summary' => $index === 50 ? 'সম্পূর্ণ বিবরণ & বিশেষ তথ্য' : 'সংক্ষিপ্ত বিবরণ '.$index,
            'featured_media_id' => $index === 50 ? $media->getKey() : null,
            'status' => ArticleStatus::Published,
            'published_at' => now()->subMinutes($index),
        ]);

        if ($index === 1) {
            $article->authors()->attach($contributor->getKey(), ['author_order' => 1]);
        }
    }

    $xml = parseSeoXml($this->get(route('public.rss'))->assertOk()
        ->assertHeader('Content-Type', 'application/rss+xml; charset=UTF-8')
        ->getContent());
    $items = $xml->channel->item;
    $creatorNamespace = 'http://purl.org/dc/elements/1.1/';

    expect(count($items))->toBe(50)
        ->and((string) $items[0]->title)->toBe('সংবাদ 1')
        ->and((string) $items[0]->children($creatorNamespace)->creator)->toBe('RSS Reporter')
        ->and((string) $items[1]->children($creatorNamespace)->creator)->toBe('')
        ->and((string) $items[49]->description)->toBe('সম্পূর্ণ বিবরণ & বিশেষ তথ্য')
        ->and((string) $items[49]->link)->toContain('rss-story-50')
        ->and((string) $items[49]->enclosure['length'])->toBe('4321')
        ->and((string) $items[49]->enclosure['type'])->toBe('image/jpeg');
});

it('filters RSS by active editorial category and includes the configured site rules in robots', function (): void {
    $category = Category::factory()->create([
        'name' => 'খেলাধুলা',
        'slug' => 'sports-seo',
        'kind' => CategoryKind::Editorial,
        'is_active' => true,
    ]);
    $article = Article::factory()->create([
        'category_id' => $category->getKey(),
        'title' => 'বিভাগীয় সংবাদ',
        'slug' => 'category-rss-story',
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);
    Article::factory()->create([
        'title' => 'অন্য বিভাগের সংবাদ',
        'slug' => 'other-category-rss-story',
        'status' => ArticleStatus::Published,
        'published_at' => now()->subMinute(),
    ]);
    SiteSetting::query()->create([
        'setting_key' => 'robots.rules',
        'setting_value' => ['User-agent: *', 'Allow: /'],
    ]);

    $rss = parseSeoXml($this->get(route('public.rss', ['categorySlug' => $category->slug]))
        ->assertOk()
        ->getContent());
    $robots = $this->get(route('public.robots'))
        ->assertOk()
        ->assertHeader('Content-Type', 'text/plain; charset=UTF-8')
        ->getContent();

    expect(count($rss->channel->item))->toBe(1)
        ->and((string) $rss->channel->item[0]->link)->toBe(route('public.articles.show', [
            'id' => $article->getKey(),
            'slug' => $article->slug,
        ]))
        ->and($robots)->toContain('Allow: /')
        ->and($robots)->toContain('Disallow: /admin')
        ->and($robots)->toContain('Disallow: /account')
        ->and($robots)->toContain('Disallow: /search')
        ->and($robots)->toContain('Sitemap: '.route('public.sitemap.index'));
});

it('emits Organization and WebSite search structured data on the homepage', function (): void {
    $this->get(route('public.home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('seo.json_ld.@graph.0.@type', 'Organization')
            ->where('seo.json_ld.@graph.1.@type', 'WebSite')
            ->where('seo.json_ld.@graph.1.potentialAction.@type', 'SearchAction')
            ->where(
                'seo.json_ld.@graph.1.potentialAction.target.urlTemplate',
                route('public.search').'?q={search_term_string}',
            ));
});

it('uses Organization authors for news-agency contributors and the site as publisher', function (): void {
    $article = Article::factory()->create([
        'title' => 'সংবাদ সংস্থার প্রতিবেদন',
        'slug' => 'agency-author-news',
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);
    $agency = Contributor::factory()->create([
        'name' => 'জাতীয় সংবাদ সংস্থা',
        'contributor_type' => ContributorType::Agency,
    ]);
    $article->authors()->attach($agency->getKey(), ['author_order' => 1]);

    $this->get(route('public.articles.show', [
        'id' => $article->getKey(),
        'slug' => $article->slug,
    ]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('seo.json_ld.@graph.0.author.0.@type', 'Organization')
            ->where('seo.json_ld.@graph.0.author.0.name', $agency->name)
            ->where('seo.json_ld.@graph.0.publisher.@type', 'Organization')
            ->where('seo.json_ld.@graph.0.publisher.logo.@type', 'ImageObject'));
});

it('invalidates cached public SEO documents after publication cache refresh', function (): void {
    $cache = app(PublicSeoCache::class);
    $cache->remember('test-document', static fn (): string => 'old');
    (new RefreshArticleSitemap(1))->handle($cache);

    expect($cache->remember('test-document', static fn (): string => 'new'))->toBe('new');
});
