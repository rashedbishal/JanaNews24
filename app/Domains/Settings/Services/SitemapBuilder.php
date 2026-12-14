<?php

namespace App\Domains\Settings\Services;

use App\Domains\Contributors\Models\Contributor;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Models\Article;
use App\Domains\Taxonomy\Enums\CategoryKind;
use App\Domains\Taxonomy\Models\Category;
use App\Support\XmlResponse;
use Illuminate\Support\Facades\DB;

class SitemapBuilder
{
    public function __construct(
        private readonly PublicSeoCache $cache,
        private readonly PublicSiteSettings $siteSettings,
    ) {}

    public function index(): string
    {
        return $this->cache->remember('sitemap:index', function (): string {
            $locations = [
                route('public.sitemap.categories'),
                route('public.sitemap.contributors'),
                route('public.sitemap.news'),
            ];
            $months = DB::table('articles')
                ->where('status', ArticleStatus::Published->value)
                ->whereNull('deleted_at')
                ->whereNotNull('published_at')
                ->selectRaw('YEAR(published_at) AS year, MONTH(published_at) AS month')
                ->groupByRaw('YEAR(published_at), MONTH(published_at)')
                ->orderByRaw('YEAR(published_at) DESC, MONTH(published_at) DESC')
                ->get();

            foreach ($months as $month) {
                $locations[] = route('public.sitemap.articles', [
                    'year' => (int) $month->year,
                    'month' => sprintf('%02d', (int) $month->month),
                ]);
            }

            $entries = array_map(
                static fn (string $location): string => '<sitemap><loc>'.XmlResponse::escape($location).'</loc></sitemap>',
                $locations,
            );

            return '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'.implode('', $entries).'</sitemapindex>';
        });
    }

    public function articles(int $year, int $month): string
    {
        return $this->cache->remember("sitemap:articles:{$year}:{$month}", function () use ($year, $month): string {
            $articles = Article::query()
                ->publicVisible()
                ->whereYear('published_at', $year)
                ->whereMonth('published_at', $month)
                ->orderByDesc('published_at')
                ->orderByDesc('id')
                ->get([
                    'id',
                    'slug',
                    'canonical_url',
                    'published_at',
                    'content_updated_at',
                ]);
            $urls = [];

            foreach ($articles as $article) {
                $location = $article->canonical_url ?: route('public.articles.show', [
                    'id' => $article->getKey(),
                    'slug' => $article->slug,
                ]);
                $lastModified = $article->content_updated_at ?? $article->published_at;
                $urls[] = '<url><loc>'.XmlResponse::escape($location).'</loc>'
                    .($lastModified === null ? '' : '<lastmod>'.$lastModified->toIso8601String().'</lastmod>')
                    .'</url>';
            }

            return $this->urlSet($urls);
        });
    }

    public function categories(): string
    {
        return $this->cache->remember('sitemap:categories', function (): string {
            $categories = Category::query()
                ->where('kind', CategoryKind::Editorial->value)
                ->where('is_active', true)
                ->orderBy('id')
                ->get(['slug', 'updated_at']);
            $urls = [];

            foreach ($categories as $category) {
                $location = route('public.categories.show', ['slug' => $category->slug]);
                $urls[] = '<url><loc>'.XmlResponse::escape($location).'</loc>'
                    .($category->updated_at === null ? '' : '<lastmod>'.$category->updated_at->toIso8601String().'</lastmod>')
                    .'</url>';
            }

            return $this->urlSet($urls);
        });
    }

    public function contributors(): string
    {
        return $this->cache->remember('sitemap:contributors', function (): string {
            $contributors = Contributor::query()
                ->where('is_active', true)
                ->orderBy('id')
                ->get(['slug', 'updated_at']);
            $urls = [];

            foreach ($contributors as $contributor) {
                $location = route('public.contributors.show', ['slug' => $contributor->slug]);
                $urls[] = '<url><loc>'.XmlResponse::escape($location).'</loc>'
                    .($contributor->updated_at === null ? '' : '<lastmod>'.$contributor->updated_at->toIso8601String().'</lastmod>')
                    .'</url>';
            }

            return $this->urlSet($urls);
        });
    }

    public function news(): string
    {
        return $this->cache->remember('sitemap:news', function (): string {
            $now = now('UTC');
            $articles = Article::query()
                ->publicVisible()
                ->where('published_at', '>=', $now->copy()->subHours(48))
                ->where('published_at', '<=', $now)
                ->orderByDesc('published_at')
                ->orderByDesc('id')
                ->get(['id', 'title', 'slug', 'canonical_url', 'published_at']);
            $site = $this->siteSettings->get();
            $entries = [];

            foreach ($articles as $article) {
                $location = $article->canonical_url ?: route('public.articles.show', [
                    'id' => $article->getKey(),
                    'slug' => $article->slug,
                ]);
                $entries[] = '<url><loc>'.XmlResponse::escape($location).'</loc><news:news>'
                    .'<news:publication><news:name>'.XmlResponse::escape($site['name']).'</news:name>'
                    .'<news:language>bn</news:language></news:publication>'
                    .'<news:publication_date>'.XmlResponse::escape($article->published_at?->toIso8601String() ?? '').'</news:publication_date>'
                    .'<news:title>'.XmlResponse::escape($article->title).'</news:title>'
                    .'</news:news></url>';
            }

            return '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" '
                .'xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">'.implode('', $entries).'</urlset>';
        });
    }

    /**
     * @param  list<string>  $urls
     */
    private function urlSet(array $urls): string
    {
        return '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'.implode('', $urls).'</urlset>';
    }
}
