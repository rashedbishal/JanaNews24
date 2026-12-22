<?php

namespace App\Domains\Media\Http\Controllers\Admin;

use App\Domains\Identity\Models\User;
use App\Domains\Media\Actions\SaveGallery;
use App\Domains\Media\Http\Requests\Admin\GallerySaveRequest;
use App\Domains\Media\Models\Gallery;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class GalleryController
{
    public function index(Request $request): Response
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
        ]);
        $search = trim((string) ($filters['search'] ?? ''));
        $galleries = Gallery::query()
            ->with(['cover:id,storage_path,disk,variants,alt_text'])
            ->withCount('items')
            ->when($search !== '', static function (Builder $query) use ($search): void {
                $query->where(static function (Builder $query) use ($search): void {
                    $query->where('title', 'like', "%{$search}%")
                        ->orWhere('slug', 'like', "%{$search}%");
                });
            })
            ->orderByDesc('updated_at')
            ->paginate(20)
            ->withQueryString()
            ->through(static fn (Gallery $gallery): array => [
                'id' => (int) $gallery->getKey(),
                'title' => $gallery->title,
                'slug' => $gallery->slug,
                'status' => $gallery->status->value,
                'status_label' => $gallery->status->label(),
                'items_count' => $gallery->items_count,
                'cover_url' => $gallery->cover?->url,
                'updated_at' => $gallery->updated_at?->toIso8601String(),
            ]);

        return Inertia::render('admin/galleries/index', [
            'galleries' => $galleries,
            'filters' => ['search' => $search],
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('admin/galleries/create');
    }

    public function store(GallerySaveRequest $request, SaveGallery $saveGallery): RedirectResponse
    {
        $user = $request->user();

        if (! $user instanceof User) {
            abort(401);
        }

        $gallery = $saveGallery->handle(null, $request->validated(), $user);

        return to_route('admin.galleries.edit', ['gallery' => $gallery])
            ->with('success', __('media.gallery_created'));
    }

    public function edit(Gallery $gallery): Response
    {
        $gallery->load([
            'cover:id,storage_path,disk,variants,alt_text',
            'items.media:id,storage_path,disk,variants,alt_text,caption,credit',
        ]);

        return Inertia::render('admin/galleries/edit', [
            'gallery' => [
                'id' => (int) $gallery->getKey(),
                'title' => $gallery->title,
                'slug' => $gallery->slug,
                'description' => $gallery->description,
                'cover_media_id' => $gallery->cover_media_id === null ? null : (int) $gallery->cover_media_id,
                'cover' => $gallery->cover === null ? null : [
                    'url' => $gallery->cover->url,
                    'alt' => $gallery->cover->alt_text,
                ],
                'status' => $gallery->status->value,
                'status_label' => $gallery->status->label(),
                'items' => $gallery->items
                    ->filter(static fn ($item): bool => $item->media !== null)
                    ->map(static fn ($item): array => [
                        'id' => (int) $item->getKey(),
                        'media_id' => (int) $item->media_id,
                        'url' => $item->media->url,
                        'alt' => $item->media->alt_text,
                        'caption' => $item->caption,
                        'credit' => $item->media->credit,
                    ])
                    ->values()
                    ->all(),
            ],
        ]);
    }

    public function update(
        GallerySaveRequest $request,
        Gallery $gallery,
        SaveGallery $saveGallery,
    ): RedirectResponse {
        $user = $request->user();

        if (! $user instanceof User) {
            abort(401);
        }

        $saveGallery->handle($gallery, $request->validated(), $user);

        return back()->with('success', __('media.gallery_updated'));
    }

    public function destroy(Gallery $gallery, SaveGallery $saveGallery): RedirectResponse
    {
        $saveGallery->delete($gallery);

        return to_route('admin.galleries.index')->with('success', __('media.gallery_deleted'));
    }
}
