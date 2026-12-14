<?php

namespace App\Domains\Settings\Http\Controllers\Public\Seo;

use App\Domains\Editorial\Models\Article;
use App\Domains\Settings\Services\PublicSeoCache;
use App\Domains\Settings\Services\PublicSiteSettings;
use App\Domains\Taxonomy\Enums\CategoryKind;
use App\Domains\Taxonomy\Models\Category;
use App\Support\XmlResponse;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class FeedController
{
    public function __invoke(
        Request $request,
        PublicSeoCache $cache,
        PublicSiteSettings $siteSettings,
    ): Response {
        $categorySlug = $request->route('categorySlug');
        abort_if($categorySlug !== null && ! is_string($categorySlug), 404);
        $category = $categorySlug === null
            ? null
            : Category::query()
                ->where('slug', $categorySlug)
                ->where('kind', CategoryKind::Editorial->value)
                ->where('is_active', true)
                ->firstOrFail();
        $cacheKey = 'rss:'.($category?->getKey() ?? 'latest');

        $xml = $cache->remember($cacheKey, function () use ($category, $siteSettings): string {
            $query = Article::query()
                ->publicVisible()
                ->with([
                    'featuredMedia:id,storage_path,disk,file_size,mime_type,variants',
                    'authors:id,name',
                ]);

            if ($category !== null) {
                $query->where(static function (Builder $articleQuery) use ($category): void {
                    $articleQuery
                        ->where('category_id', $category->getKey())
                        ->orWhereHas('categories', static fn (Builder $categories) => $categories
                            ->where('categories.id', $category->getKey()));
                });
            }

            $articles = $query
                ->orderByDesc('published_at')
                ->orderByDesc('id')
                ->limit(50)
                ->get([
                    'id',
                    'title',
                    'slug',
                    'summary',
                    'canonical_url',
                    'published_at',
                    'featured_media_id',
                ]);
            $site = $siteSettings->get();
            $channelTitle = $category === null
                ? $site['name']
                : $site['name'].' — '.$category->name;
            $channelDescription = $category?->description ?: $site['default_meta_description'];
            $items = [];

            foreach ($articles as $article) {
                $location = $article->canonical_url ?: route('public.articles.show', [
                    'id' => $article->getKey(),
                    'slug' => $article->slug,
                ]);
                $item = '<item><title>'.XmlResponse::escape($article->title).'</title>'
                    .'<link>'.XmlResponse::escape($location).'</link>'
                    .'<guid isPermaLink="true">'.XmlResponse::escape($location).'</guid>'
                    .'<pubDate>'.XmlResponse::escape($article->published_at?->toRfc2822String() ?? '').'</pubDate>'
                    .'<description>'.XmlResponse::escape($article->summary ?? '').'</description>';

                foreach ($article->authors as $author) {
                    $item .= '<dc:creator>'.XmlResponse::escape($author->name).'</dc:creator>';
                }

                $media = $article->featuredMedia;

                if ($media !== null) {
                    $item .= '<enclosure url="'.XmlResponse::escape($media->url).'"'
                        .' length="'.(int) $media->file_size.'"'
                        .' type="'.XmlResponse::escape($media->mime_type).'" />';
                }

                $items[] = $item.'</item>';
            }

            return '<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/"><channel>'
                .'<title>'.XmlResponse::escape($channelTitle).'</title>'
                .'<link>'.XmlResponse::escape(route('public.home')).'</link>'
                .'<description>'.XmlResponse::escape($channelDescription).'</description>'
                .'<language>bn-BD</language>'
                .'<lastBuildDate>'.XmlResponse::escape(now('UTC')->toRfc2822String()).'</lastBuildDate>'
                .implode('', $items)
                .'</channel></rss>';
        });

        return XmlResponse::make($xml, 'application/rss+xml');
    }
}
