<?php

use App\Domains\Editorial\Http\Controllers\Public\ArticleController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'public/home')->name('home');
Route::get('/news/{id}/{slug?}', [ArticleController::class, 'show'])
    ->whereNumber('id')
    ->name('articles.show');
