<?php

use App\Domains\Contributors\Http\Controllers\Public\ContributorController;
use App\Domains\Editorial\Http\Controllers\Public\ArticleController;
use App\Domains\Editorial\Http\Controllers\Public\HomeController;
use App\Domains\Editorial\Http\Controllers\Public\LatestController;
use App\Domains\Geography\Http\Controllers\Public\LocationController;
use App\Domains\Settings\Http\Controllers\Public\PublicPageController;
use App\Domains\Taxonomy\Http\Controllers\Public\CategoryController;
use App\Domains\Taxonomy\Http\Controllers\Public\TagController;
use Illuminate\Support\Facades\Route;

Route::get('/', HomeController::class)->name('home');
Route::get('/latest', LatestController::class)->name('latest');
Route::get('/category/{slug}', [CategoryController::class, 'show'])->name('categories.show');
Route::get('/tag/{slug}', [TagController::class, 'show'])->name('tags.show');
Route::get('/division/{slug}', [LocationController::class, 'division'])->name('divisions.show');
Route::get('/district/{slug}', [LocationController::class, 'district'])->name('districts.show');
Route::get('/contributor/{slug}', [ContributorController::class, 'show'])->name('contributors.show');
Route::get('/news/{id}/{slug?}', [ArticleController::class, 'show'])
    ->whereNumber('id')
    ->name('articles.show');
Route::get('/pages/{page}', [PublicPageController::class, 'show'])
    ->whereIn('page', ['about', 'editorial-policy', 'privacy-policy', 'contact'])
    ->name('pages.show');
