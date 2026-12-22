<?php

namespace App\Domains\Geography\Http\Controllers\Public;

use App\Domains\Editorial\Services\PublicArticleListings;
use App\Domains\Editorial\Services\PublicListingPage;
use App\Domains\Geography\Models\District;
use App\Domains\Geography\Models\Division;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class LocationController
{
    public function division(
        string $slug,
        Request $request,
        PublicArticleListings $articles,
        PublicListingPage $page,
    ): Response {
        $division = Division::query()->where('slug', $slug)->firstOrFail();
        $results = $articles->paginate(
            "division:{$division->getKey()}",
            max(1, $request->integer('page', 1)),
            static function (Builder $query) use ($division): void {
                $query->whereHas('locations', static fn (Builder $locations): Builder => $locations->where('division_id', $division->getKey()));
            },
        );
        $description = __('public.descriptions.division_latest', ['division' => $division->name]);

        return Inertia::render('public/listing', $page->props(
            $division->name,
            $description,
            route('public.divisions.show', ['slug' => $division->slug]),
            $results,
            ['breadcrumbs' => [
                ['label' => __('public.pages.home'), 'href' => route('public.home')],
                ['label' => $division->name, 'href' => route('public.divisions.show', ['slug' => $division->slug])],
            ]],
        ));
    }

    public function district(
        string $slug,
        Request $request,
        PublicArticleListings $articles,
        PublicListingPage $page,
    ): Response {
        $district = District::query()->with('division:id,name,slug')->where('slug', $slug)->firstOrFail();
        $results = $articles->paginate(
            "district:{$district->getKey()}",
            max(1, $request->integer('page', 1)),
            static function (Builder $query) use ($district): void {
                $query->whereHas('locations', static fn (Builder $locations): Builder => $locations->where('district_id', $district->getKey()));
            },
        );
        $description = __('public.descriptions.district_latest', ['district' => $district->name]);

        return Inertia::render('public/listing', $page->props(
            $district->name,
            $description,
            route('public.districts.show', ['slug' => $district->slug]),
            $results,
            ['breadcrumbs' => [
                ['label' => __('public.pages.home'), 'href' => route('public.home')],
                [
                    'label' => $district->division->name,
                    'href' => route('public.divisions.show', ['slug' => $district->division->slug]),
                ],
                ['label' => $district->name, 'href' => route('public.districts.show', ['slug' => $district->slug])],
            ]],
        ));
    }
}
