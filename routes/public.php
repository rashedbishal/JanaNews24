<?php

use App\Domains\Editorial\Http\Controllers\Public\ArticleController;
use App\Domains\Editorial\Http\Controllers\Public\HomeController;
use App\Domains\Settings\Http\Controllers\Public\PublicPageController;
use Illuminate\Support\Facades\Route;

Route::get('/', HomeController::class)->name('home');
Route::get('/news/{id}/{slug?}', [ArticleController::class, 'show'])
    ->whereNumber('id')
    ->name('articles.show');
Route::get('/pages/{page}', [PublicPageController::class, 'show'])
    ->whereIn('page', ['about', 'editorial-policy', 'privacy-policy', 'contact'])
    ->name('pages.show');
