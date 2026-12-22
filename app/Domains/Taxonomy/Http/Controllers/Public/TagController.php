<?php

namespace App\Domains\Taxonomy\Http\Controllers\Public;

use App\Domains\Editorial\Services\PublicArticleListings;
use App\Domains\Editorial\Services\PublicListingPage;
use App\Domains\Taxonomy\Models\Tag;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class TagController
{
    public function show(
        string $slug,
        Request $request,
        PublicArticleListings $articles,
        PublicListingPage $page,
    ): Response {
        $tag = Tag::query()->where('slug', $slug)->firstOrFail();
        $results = $articles->paginate(
            "tag:{$tag->getKey()}",
            max(1, $request->integer('page', 1)),
            static function (Builder $query) use ($tag): void {
                $query->whereHas('tags', static fn (Builder $tags): Builder => $tags->where('tags.id', $tag->getKey()));
            },
        );
        $description = __('public.descriptions.tag_latest', ['tag' => $tag->name]);

        return Inertia::render('public/listing', $page->props(
            $tag->name,
            $description,
            route('public.tags.show', ['slug' => $tag->slug]),
            $results,
            ['breadcrumbs' => [
                ['label' => __('public.pages.home'), 'href' => route('public.home')],
                ['label' => $tag->name, 'href' => route('public.tags.show', ['slug' => $tag->slug])],
            ]],
        ));
    }
}
