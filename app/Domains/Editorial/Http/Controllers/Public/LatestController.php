<?php

namespace App\Domains\Editorial\Http\Controllers\Public;

use App\Domains\Editorial\Services\PublicArticleListings;
use App\Domains\Editorial\Services\PublicListingPage;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class LatestController
{
    public function __invoke(
        Request $request,
        PublicArticleListings $articles,
        PublicListingPage $page,
    ): Response {
        $pageNumber = max(1, $request->integer('page', 1));
        $description = 'সর্বশেষ প্রকাশিত সংবাদ ও গুরুত্বপূর্ণ খবর।';
        $results = $articles->paginate('latest', $pageNumber, static function (Builder $query): void {});

        return Inertia::render('public/listing', $page->props(
            'সর্বশেষ সংবাদ',
            $description,
            route('public.latest'),
            $results,
            ['breadcrumbs' => [['label' => 'প্রচ্ছদ', 'href' => route('public.home')]]],
        ));
    }
}
