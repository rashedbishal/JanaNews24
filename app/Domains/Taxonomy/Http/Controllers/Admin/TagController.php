<?php

namespace App\Domains\Taxonomy\Http\Controllers\Admin;

use App\Domains\Taxonomy\Actions\DeleteTag;
use App\Domains\Taxonomy\Actions\SaveTag;
use App\Domains\Taxonomy\Http\Requests\Admin\TagSaveRequest;
use App\Domains\Taxonomy\Models\Tag;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TagController
{
    public function index(Request $request): Response
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
        ]);
        $search = trim((string) ($filters['search'] ?? ''));
        $tags = Tag::query()
            ->withCount('articles')
            ->when($search !== '', static function (Builder $query) use ($search): void {
                $query->where(static function (Builder $query) use ($search): void {
                    $query->where('name', 'like', "%{$search}%")
                        ->orWhere('slug', 'like', "%{$search}%");
                });
            })
            ->orderBy('name')
            ->paginate(20)
            ->withQueryString()
            ->through(static fn (Tag $tag): array => [
                'id' => (int) $tag->getKey(),
                'name' => $tag->name,
                'slug' => $tag->slug,
                'articles_count' => $tag->articles_count,
            ]);

        return Inertia::render('admin/tags/index', [
            'tags' => $tags,
            'filters' => ['search' => $search],
        ]);
    }

    public function store(TagSaveRequest $request, SaveTag $saveTag): RedirectResponse
    {
        $validated = $request->validated();
        $saveTag->handle(null, (string) $validated['name'], (string) $validated['slug']);

        return to_route('admin.tags.index')->with('success', __('admin.flash.created', ['entity' => __('admin.entities.tag')]));
    }

    public function update(TagSaveRequest $request, Tag $tag, SaveTag $saveTag): RedirectResponse
    {
        $validated = $request->validated();
        $saveTag->handle($tag, (string) $validated['name'], (string) $validated['slug']);

        return to_route('admin.tags.index')->with('success', __('admin.flash.updated', ['entity' => __('admin.entities.tag')]));
    }

    public function destroy(Tag $tag, DeleteTag $deleteTag): RedirectResponse
    {
        $deleteTag->handle($tag);

        return to_route('admin.tags.index')->with('success', __('admin.flash.deleted', ['entity' => __('admin.entities.tag')]));
    }
}
