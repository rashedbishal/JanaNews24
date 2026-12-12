<?php

namespace App\Domains\Editorial\Http\Controllers\Public;

use App\Domains\Contributors\Models\Contributor;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Models\Correction;
use App\Domains\Identity\Models\User;
use App\Domains\Media\Models\Media;
use App\Domains\Settings\Services\PublicSiteSettings;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class ArticleController
{
    public function show(int $id, ?string $slug = null): Response|RedirectResponse
    {
        $article = Article::query()
            ->publicVisible()
            ->with(['category:id,name,slug', 'featuredMedia', 'authors'])
            ->with('publicCorrections')
            ->findOrFail($id);

        if ($slug !== $article->slug) {
            return redirect()->route('public.articles.show', [
                'id' => $article->getKey(),
                'slug' => $article->slug,
            ], 301);
        }

        $author = $article->author;
        $featuredMedia = $article->featuredMedia;
        $site = app(PublicSiteSettings::class)->get();
        $canonical = $article->canonical_url
            ?: route('public.articles.show', ['id' => $article->getKey(), 'slug' => $article->slug]);
        $description = $article->meta_description ?: $article->summary ?: $site['default_meta_description'];
        $seoTitle = $article->meta_title ?: $article->title;
        $imageUrl = $featuredMedia instanceof Media ? $featuredMedia->url : $site['logo_url'];
        $jsonLdAuthors = $article->authors
            ->map(static fn (Contributor $contributor): array => [
                '@type' => 'Person',
                'name' => $contributor->name,
            ])
            ->values()
            ->all();

        if ($jsonLdAuthors === [] && $author instanceof User) {
            $jsonLdAuthors[] = [
                '@type' => 'Person',
                'name' => $author->name,
            ];
        }

        return Inertia::render('public/article', [
            'seo' => [
                'title' => $seoTitle,
                'site_name' => $site['name'],
                'description' => $description,
                'canonical' => $canonical,
                'type' => 'article',
                'image' => $imageUrl,
                'json_ld' => [
                    '@context' => 'https://schema.org',
                    '@type' => 'NewsArticle',
                    'headline' => $article->title,
                    'description' => $description,
                    'datePublished' => $article->published_at?->toIso8601String(),
                    'dateModified' => ($article->content_updated_at ?? $article->published_at)?->toIso8601String(),
                    'mainEntityOfPage' => [
                        '@type' => 'WebPage',
                        '@id' => $canonical,
                    ],
                    'image' => [$imageUrl],
                    'author' => $jsonLdAuthors,
                    'publisher' => [
                        '@type' => 'Organization',
                        'name' => $site['name'],
                        'logo' => [
                            '@type' => 'ImageObject',
                            'url' => $site['logo_url'],
                        ],
                    ],
                    'inLanguage' => 'bn-BD',
                ],
            ],
            'article' => [
                'id' => (int) $article->getKey(),
                'title' => $article->title,
                'slug' => $article->slug,
                'subtitle' => $article->subtitle,
                'summary' => $article->summary,
                'body' => $article->body ?? ['type' => 'doc', 'content' => []],
                'meta_title' => $article->meta_title,
                'meta_description' => $article->meta_description,
                'canonical_url' => $canonical,
                'is_sponsored' => $article->is_sponsored,
                'sponsor_name' => $article->sponsor_name,
                'published_at' => $article->published_at?->toIso8601String(),
                'content_updated_at' => $article->content_updated_at?->toIso8601String(),
                'category' => $article->category === null ? null : [
                    'name' => $article->category->name,
                    'slug' => $article->category->slug,
                ],
                'reporter_name' => $author instanceof User ? $author->name : null,
                'authors' => $article->authors
                    ->map(static fn (Contributor $contributor): array => [
                        'name' => $contributor->name,
                        'slug' => $contributor->slug,
                    ])->all(),
                'featured_image' => $featuredMedia instanceof Media ? [
                    'url' => $featuredMedia->url,
                    'alt' => $featuredMedia->alt_text,
                    'caption' => $article->featured_image_caption,
                    'credit' => $article->featured_image_credit,
                ] : null,
                'corrections' => $article->publicCorrections
                    ->map(static fn (Correction $correction): array => [
                        'id' => (int) $correction->getKey(),
                        'correction_note' => $correction->correction_note,
                        'previous_text' => $correction->previous_text,
                        'corrected_text' => $correction->corrected_text,
                        'created_at' => $correction->created_at?->toIso8601String(),
                    ])->all(),
            ],
        ]);
    }
}
