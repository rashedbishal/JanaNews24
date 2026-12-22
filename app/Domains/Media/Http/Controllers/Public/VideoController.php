<?php

namespace App\Domains\Media\Http\Controllers\Public;

use App\Domains\Editorial\Models\Article;
use App\Domains\Media\Enums\MediaType;
use App\Domains\Media\Models\ExternalVideo;
use App\Domains\Media\Models\Media;
use App\Domains\Settings\Services\PublicSiteSettings;
use App\Domains\Taxonomy\Enums\CategoryKind;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Inertia\Inertia;
use Inertia\Response;

class VideoController
{
    public function __invoke(PublicSiteSettings $siteSettings): Response
    {
        $site = $siteSettings->get();
        $articles = Article::query()
            ->publicVisible()
            ->where(static function (Builder $query): void {
                $query
                    ->whereHas('externalVideos')
                    ->orWhereHas('media', static fn (Builder $media) => $media
                        ->where('media_type', MediaType::Video->value))
                    ->orWhereHas('category', static fn (Builder $category) => $category
                        ->where('kind', CategoryKind::Editorial->value)
                        ->where(static function (Builder $categoryQuery): void {
                            $categoryQuery
                                ->where('name', 'like', '%ভিডিও%')
                                ->orWhere('slug', 'like', '%video%');
                        }))
                    ->orWhereHas('categories', static fn (Builder $categories) => $categories
                        ->where('kind', CategoryKind::Editorial->value)
                        ->where(static function (Builder $categoryQuery): void {
                            $categoryQuery
                                ->where('name', 'like', '%ভিডিও%')
                                ->orWhere('slug', 'like', '%video%');
                        }));
            })
            ->with([
                'externalVideos' => static fn (BelongsToMany $videos) => $videos
                    ->select([
                        'external_videos.id',
                        'provider',
                        'provider_video_id',
                        'title',
                        'caption',
                        'credit',
                        'thumbnail_media_id',
                    ])
                    ->with('thumbnail:id,storage_path,disk,variants,alt_text'),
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
                'category:id,name,slug,is_active',
                'featuredMedia:id,storage_path,disk,variants,alt_text',
            ])
            ->orderByDesc('published_at')
            ->orderByDesc('articles.id')
            ->paginate(20)
            ->through(static fn (Article $article): array => [
                'id' => (int) $article->getKey(),
                'title' => $article->title,
                'slug' => $article->slug,
                'summary' => $article->summary,
                'published_at' => $article->published_at?->toIso8601String(),
                'videos' => $article->externalVideos
                    ->map(static fn (ExternalVideo $video): array => [
                        'kind' => 'external',
                        'id' => (int) $video->getKey(),
                        'title' => $video->title,
                        'caption' => data_get($video, 'pivot.caption_override') ?: $video->caption,
                        'credit' => $video->credit,
                        'provider' => $video->provider->value,
                        'provider_video_id' => $video->provider_video_id,
                        'poster_url' => $video->thumbnail?->url,
                    ])
                    ->concat($article->media
                        ->filter(static fn (Media $media): bool => $media->media_type === MediaType::Video)
                        ->map(static fn (Media $media): array => [
                            'kind' => 'self-hosted',
                            'id' => (int) $media->getKey(),
                            'title' => $media->original_name,
                            'caption' => data_get($media, 'pivot.caption_override') ?: $media->caption,
                            'credit' => $media->credit,
                            'url' => $media->url,
                            'mime_type' => $media->mime_type,
                            'poster_url' => $article->featuredMedia?->url ?: $site['logo_url'],
                        ]))
                    ->values()
                    ->all(),
                'category' => $article->category === null ? null : [
                    'name' => $article->category->name,
                    'slug' => $article->category->is_active ? $article->category->slug : null,
                ],
            ]);

        return Inertia::render('public/video', [
            'title' => __('public.video_title'),
            'articles' => $articles,
            'seo' => [
                'title' => __('public.video_title'),
                'site_name' => $site['name'],
                'description' => __('public.descriptions.video_index'),
                'canonical' => route('public.videos'),
                'type' => 'website',
                'image' => $site['logo_url'],
                'json_ld' => [
                    '@context' => 'https://schema.org',
                    '@type' => 'CollectionPage',
                    'name' => __('public.video_title'),
                    'url' => route('public.videos'),
                    'inLanguage' => 'bn-BD',
                ],
            ],
        ]);
    }
}
