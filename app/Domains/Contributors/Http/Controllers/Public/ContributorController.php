<?php

namespace App\Domains\Contributors\Http\Controllers\Public;

use App\Domains\Contributors\Models\Contributor;
use App\Domains\Editorial\Services\PublicArticleListings;
use App\Domains\Editorial\Services\PublicListingPage;
use App\Domains\Media\Models\Media;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ContributorController
{
    public function show(
        string $slug,
        Request $request,
        PublicArticleListings $articles,
        PublicListingPage $page,
    ): Response {
        $contributor = Contributor::query()
            ->with('profileMedia:id,storage_path,disk,variants,alt_text')
            ->where('slug', $slug)
            ->where('is_active', true)
            ->firstOrFail();
        $results = $articles->paginate(
            "contributor:{$contributor->getKey()}",
            max(1, $request->integer('page', 1)),
            static function (Builder $query) use ($contributor): void {
                $query->whereHas('authors', static fn (Builder $authors): Builder => $authors->where('contributors.id', $contributor->getKey()));
            },
        );
        $profileMedia = $contributor->profileMedia;
        $profileImage = $profileMedia instanceof Media ? $profileMedia->url : null;
        $description = $contributor->bio ?: __('public.descriptions.contributor_articles', [
            'contributor' => $contributor->name,
        ]);

        return Inertia::render('public/listing', $page->props(
            $contributor->name,
            $description,
            route('public.contributors.show', ['slug' => $contributor->slug]),
            $results,
            [
                'breadcrumbs' => [
                    ['label' => __('public.pages.home'), 'href' => route('public.home')],
                    ['label' => $contributor->name, 'href' => route('public.contributors.show', ['slug' => $contributor->slug])],
                ],
                'profile' => [
                    'name' => $contributor->name,
                    'designation' => $contributor->designation,
                    'bio' => $contributor->bio,
                    'image' => $profileImage,
                    'image_alt' => $profileMedia?->alt_text,
                ],
            ],
        ));
    }
}
