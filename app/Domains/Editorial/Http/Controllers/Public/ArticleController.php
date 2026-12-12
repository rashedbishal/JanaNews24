<?php

namespace App\Domains\Editorial\Http\Controllers\Public;

use App\Domains\Contributors\Enums\ContributorType;
use App\Domains\Contributors\Models\Contributor;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Models\ArticleLocation;
use App\Domains\Editorial\Models\Correction;
use App\Domains\Editorial\Services\PublicArticleCache;
use App\Domains\Editorial\Services\PublicArticleListings;
use App\Domains\Editorial\Services\RelatedArticles;
use App\Domains\Engagement\Enums\CommentStatus;
use App\Domains\Engagement\Models\Comment;
use App\Domains\Engagement\Services\CommentsEnabled;
use App\Domains\Identity\Models\User;
use App\Domains\Media\Enums\MediaType;
use App\Domains\Media\Models\ExternalVideo;
use App\Domains\Media\Models\Media;
use App\Domains\Readers\Models\Reader;
use App\Domains\Settings\Services\PublicSiteSettings;
use App\Domains\Taxonomy\Models\Category;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\Cache;
use Inertia\Inertia;
use Inertia\Response;

class ArticleController
{
    public function __construct(
        private readonly PublicArticleCache $publicArticleCache,
        private readonly PublicSiteSettings $siteSettings,
        private readonly RelatedArticles $relatedArticles,
        private readonly PublicArticleListings $articleListings,
        private readonly CommentsEnabled $commentsEnabled,
    ) {}

    public function show(Request $request, int $id, ?string $slug = null): Response|RedirectResponse
    {
        /** @var Article $article */
        $article = Cache::remember(
            $this->publicArticleCache->articleKey($id),
            now()->addMinutes(5),
            static fn (): Article => Article::query()
                ->publicVisible()
                ->with([
                    'category:id,name,slug,parent_id,is_active',
                    'featuredMedia:id,storage_path,disk,variants,alt_text,caption,credit',
                    'externalVideos.thumbnail:id,storage_path,disk,variants,alt_text',
                    'media' => static fn (BelongsToMany $media) => $media
                        ->select([
                            'media.id',
                            'original_name',
                            'storage_path',
                            'disk',
                            'variants',
                            'alt_text',
                            'media_type',
                            'mime_type',
                            'caption',
                            'credit',
                        ])
                        ->where('media_type', MediaType::Video->value),
                    'author:id,name',
                    'authors:id,name,slug,is_active,contributor_type',
                    'tags:id,name,slug',
                    'locations.division:id,name,slug',
                    'locations.district:id,name,slug',
                    'locations.upazila:id,name,slug',
                    'publicCorrections',
                ])
                ->findOrFail($id),
        );

        if ($slug !== $article->slug) {
            return redirect()->route('public.articles.show', [
                'id' => $article->getKey(),
                'slug' => $article->slug,
            ], 301);
        }

        $relatedArticles = $this->relatedArticles->for($article);
        $author = $article->author;
        $featuredMedia = $article->featuredMedia;
        $reader = $request->user('reader');
        $isBookmarked = $reader instanceof Reader
            && $reader->bookmarks()->where('article_id', $article->getKey())->exists();
        $site = $this->siteSettings->get();
        $canonical = $article->canonical_url
            ?: route('public.articles.show', ['id' => $article->getKey(), 'slug' => $article->slug]);
        $description = $article->meta_description ?: $article->summary ?: $site['default_meta_description'];
        $seoTitle = $article->meta_title ?: $article->title;
        $imageUrl = $site['logo_url'];

        if ($featuredMedia instanceof Media) {
            $imageUrl = $featuredMedia->hasVariant(1200)
                ? $featuredMedia->variantUrl(1200)
                : $featuredMedia->url;
        }

        $jsonLdAuthors = $article->authors
            ->map(static fn (Contributor $contributor): array => [
                '@type' => $contributor->contributor_type === ContributorType::Agency ? 'Organization' : 'Person',
                'name' => $contributor->name,
                ...($contributor->is_active ? [
                    'url' => route('public.contributors.show', ['slug' => $contributor->slug]),
                ] : []),
            ])
            ->values()
            ->all();

        if ($jsonLdAuthors === [] && $author instanceof User) {
            $jsonLdAuthors[] = [
                '@type' => 'Person',
                'name' => $author->name,
            ];
        }
        if ($jsonLdAuthors === []) {
            $jsonLdAuthors[] = [
                '@type' => 'Organization',
                'name' => $site['name'],
                'url' => route('public.home'),
            ];
        }

        $categoryPath = $this->categoryPath($article->category);
        $breadcrumbs = [['label' => 'প্রচ্ছদ', 'href' => route('public.home')]];

        foreach ($categoryPath as $category) {
            $breadcrumbs[] = $category->is_active
                ? [
                    'label' => $category->name,
                    'href' => route('public.categories.show', ['slug' => $category->slug]),
                ]
                : ['label' => $category->name];
        }
        $breadcrumbs[] = ['label' => $article->title];

        $breadcrumbItems = [];
        foreach ($breadcrumbs as $index => $breadcrumb) {
            $breadcrumbItems[] = [
                '@type' => 'ListItem',
                'position' => $index + 1,
                'name' => $breadcrumb['label'],
                'item' => $breadcrumb['href'] ?? $canonical,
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
                    '@graph' => [
                        [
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
                                '@id' => route('public.home').'#organization',
                                'name' => $site['name'],
                                'url' => route('public.home'),
                                'logo' => [
                                    '@type' => 'ImageObject',
                                    'url' => $site['logo_url'],
                                ],
                            ],
                            'inLanguage' => 'bn-BD',
                        ],
                        [
                            '@type' => 'BreadcrumbList',
                            'itemListElement' => $breadcrumbItems,
                        ],
                    ],
                ],
            ],
            'article' => [
                'id' => (int) $article->getKey(),
                'is_bookmarked' => $isBookmarked,
                'title' => $article->title,
                'slug' => $article->slug,
                'subtitle' => $article->subtitle,
                'summary' => $article->summary,
                'body' => $article->body ?? ['type' => 'doc', 'content' => []],
                'canonical_url' => $canonical,
                'is_sponsored' => $article->is_sponsored,
                'sponsor_name' => $article->sponsor_name,
                'published_at' => $article->published_at?->toIso8601String(),
                'content_updated_at' => $article->content_updated_at?->toIso8601String(),
                'category' => $article->category === null ? null : [
                    'name' => $article->category->name,
                    'slug' => $article->category->is_active ? $article->category->slug : null,
                ],
                'breadcrumbs' => $breadcrumbs,
                'reporter_name' => $author instanceof User ? $author->name : null,
                'authors' => $article->authors
                    ->map(static fn (Contributor $contributor): array => [
                        'name' => $contributor->name,
                        'slug' => $contributor->is_active ? $contributor->slug : null,
                    ])->all(),
                'featured_image' => $featuredMedia instanceof Media ? [
                    'url' => $featuredMedia->url,
                    'alt' => $featuredMedia->alt_text,
                    'caption' => $article->featured_image_caption ?: $featuredMedia->caption,
                    'credit' => $article->featured_image_credit ?: $featuredMedia->credit,
                ] : null,
                'tags' => $article->tags
                    ->map(static fn ($tag): array => [
                        'name' => $tag->name,
                        'slug' => $tag->slug,
                    ])->all(),
                'locations' => $article->locations
                    ->map(static fn (ArticleLocation $location): array => [
                        'division' => [
                            'name' => $location->division->name,
                            'slug' => $location->division->slug,
                        ],
                        'district' => $location->district === null ? null : [
                            'name' => $location->district->name,
                            'slug' => $location->district->slug,
                        ],
                        'upazila' => $location->upazila === null ? null : [
                            'name' => $location->upazila->name,
                            'slug' => $location->upazila->slug,
                        ],
                    ])->all(),
                'corrections' => $article->publicCorrections
                    ->map(static fn (Correction $correction): array => [
                        'id' => (int) $correction->getKey(),
                        'correction_note' => $correction->correction_note,
                        'previous_text' => $correction->previous_text,
                        'corrected_text' => $correction->corrected_text,
                        'created_at' => $correction->created_at?->toIso8601String(),
                    ])->all(),
            ],
            'video_embeds' => $article->externalVideos
                ->mapWithKeys(static fn (ExternalVideo $video): array => [
                    (int) $video->getKey() => [
                        'title' => $video->title,
                        'poster_url' => $video->thumbnail?->url,
                        'credit' => $video->credit,
                    ],
                ])
                ->all(),
            'video_files' => $article->media
                ->filter(static fn (Media $media): bool => $media->media_type === MediaType::Video)
                ->map(static fn (Media $media): array => [
                    'id' => (int) $media->getKey(),
                    'url' => $media->url,
                    'mime_type' => $media->mime_type,
                    'title' => $media->original_name,
                    'caption' => data_get($media, 'pivot.caption_override') ?: $media->caption,
                    'credit' => $media->credit,
                    'poster_url' => $featuredMedia?->url ?: $site['logo_url'],
                ])
                ->values()
                ->all(),
            'related_articles' => $this->articleListings->toCards($relatedArticles),
            'comments_enabled' => $this->commentsEnabled->isEnabled()
                && filter_var(
                    Article::query()->whereKey($article->getKey())->value('allow_comments'),
                    FILTER_VALIDATE_BOOLEAN,
                ),
            'comments' => $this->approvedComments($article),
        ]);
    }

    /**
     * @return LengthAwarePaginator<int, array{
     *     id: int,
     *     name: string,
     *     body: string,
     *     created_at: ?string,
     *     replies: array<int, array{id: int, name: string, body: string, created_at: ?string}>
     * }>
     */
    private function approvedComments(Article $article): LengthAwarePaginator
    {
        return Comment::query()
            ->where('article_id', $article->getKey())
            ->where('status', CommentStatus::Approved->value)
            ->whereNull('parent_id')
            ->with([
                'reader:id,name',
                'replies' => static fn ($query) => $query
                    ->where('status', CommentStatus::Approved->value)
                    ->with('reader:id,name')
                    ->oldest(),
            ])
            ->oldest()
            ->paginate(10)
            ->through(fn (Comment $comment): array => [
                'id' => (int) $comment->getKey(),
                'name' => $this->commenterName($comment),
                'body' => $comment->body,
                'created_at' => $comment->created_at?->toIso8601String(),
                'replies' => $comment->replies
                    ->map(fn (Comment $reply): array => [
                        'id' => (int) $reply->getKey(),
                        'name' => $this->commenterName($reply),
                        'body' => $reply->body,
                        'created_at' => $reply->created_at?->toIso8601String(),
                    ])
                    ->values()
                    ->all(),
            ]);
    }

    private function commenterName(Comment $comment): string
    {
        $reader = $comment->getRelationValue('reader');

        return $reader instanceof Reader ? $reader->name : ($comment->guest_name ?? 'পাঠক');
    }

    /**
     * @return list<Category>
     */
    private function categoryPath(?Category $category): array
    {
        $path = [];

        while ($category !== null) {
            $path[] = $category;
            $category = $category->parent()->first(['id', 'parent_id', 'name', 'slug']);
        }

        return array_reverse($path);
    }
}
