<?php

namespace App\Domains\Media\Http\Controllers\Public;

use App\Domains\Media\Models\Gallery;
use App\Domains\Settings\Services\PublicSiteSettings;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class GalleryController
{
    public function index(PublicSiteSettings $siteSettings): Response
    {
        $galleries = Gallery::query()
            ->publicVisible()
            ->with(['cover:id,storage_path,disk,variants,alt_text'])
            ->withCount(['items as visible_items_count' => static fn ($items) => $items
                ->whereHas('media', static fn ($media) => $media->whereNull('deleted_at'))])
            ->orderByDesc('published_at')
            ->orderByDesc('id')
            ->paginate(20)
            ->through(static fn (Gallery $gallery): array => [
                'id' => (int) $gallery->getKey(),
                'title' => $gallery->title,
                'slug' => $gallery->slug,
                'description' => $gallery->description,
                'cover_url' => $gallery->cover?->url,
                'image_count' => (int) $gallery->visible_items_count,
                'published_at' => $gallery->published_at?->toIso8601String(),
            ]);

        $site = $siteSettings->get();

        return Inertia::render('public/galleries', [
            'galleries' => $galleries,
            'seo' => [
                'title' => __('public.gallery_title'),
                'site_name' => $site['name'],
                'description' => __('public.descriptions.gallery_index'),
                'canonical' => route('public.photos'),
                'type' => 'website',
                'image' => $site['logo_url'],
                'json_ld' => [
                    '@context' => 'https://schema.org',
                    '@type' => 'CollectionPage',
                    'name' => __('public.gallery_title'),
                    'url' => route('public.photos'),
                    'inLanguage' => 'bn-BD',
                ],
            ],
        ]);
    }

    public function show(
        PublicSiteSettings $siteSettings,
        int $id,
        ?string $slug = null,
    ): Response|RedirectResponse {
        $gallery = Gallery::query()
            ->publicVisible()
            ->with([
                'cover:id,storage_path,disk,variants,alt_text,caption,credit',
                'items.media:id,storage_path,disk,variants,alt_text,caption,credit',
            ])
            ->findOrFail($id);

        if ($slug !== $gallery->slug) {
            return redirect()->route('public.gallery.show', [
                'id' => $gallery->getKey(),
                'slug' => $gallery->slug,
            ], 301);
        }

        $items = $gallery->items
            ->filter(static fn ($item): bool => $item->media !== null)
            ->map(static fn ($item): array => [
                'id' => (int) $item->getKey(),
                'url' => $item->media->url,
                'alt' => $item->media->alt_text,
                'caption' => $item->caption ?: $item->media->caption,
                'credit' => $item->media->credit,
            ])
            ->values()
            ->all();

        $site = $siteSettings->get();
        $canonical = route('public.gallery.show', [
            'id' => $gallery->getKey(),
            'slug' => $gallery->slug,
        ]);

        return Inertia::render('public/gallery', [
            'gallery' => [
                'id' => (int) $gallery->getKey(),
                'title' => $gallery->title,
                'slug' => $gallery->slug,
                'description' => $gallery->description,
                'cover_url' => $gallery->cover?->url,
                'published_at' => $gallery->published_at?->toIso8601String(),
                'items' => $items,
            ],
            'seo' => [
                'title' => $gallery->title,
                'site_name' => $site['name'],
                'description' => $gallery->description ?: __('public.descriptions.gallery_detail'),
                'canonical' => $canonical,
                'type' => 'article',
                'image' => $gallery->cover?->url ?: $site['logo_url'],
                'json_ld' => [
                    '@context' => 'https://schema.org',
                    '@type' => 'ImageGallery',
                    'name' => $gallery->title,
                    'description' => $gallery->description,
                    'url' => $canonical,
                    'datePublished' => $gallery->published_at?->toIso8601String(),
                    'image' => array_column($items, 'url'),
                    'inLanguage' => 'bn-BD',
                ],
            ],
        ]);
    }
}
