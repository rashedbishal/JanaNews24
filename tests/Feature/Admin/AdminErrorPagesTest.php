<?php

use Illuminate\Support\Facades\Route;

test('admin not-found responses use the admin shell page', function (): void {
    $this->get('/admin/r7-missing-page')
        ->assertNotFound()
        ->assertInertia(fn ($page) => $page->component('admin/errors/not-found'));
});

test('admin server errors use the admin shell page', function (): void {
    Route::get('/admin/r7-server-error', static fn () => abort(500));

    $this->get('/admin/r7-server-error')
        ->assertInternalServerError()
        ->assertInertia(fn ($page) => $page->component('admin/errors/server-error'));
});

test('public not-found responses keep the public error page', function (): void {
    $this->get('/r7-public-missing-page')
        ->assertNotFound()
        ->assertInertia(fn ($page) => $page->component('public/errors/404'));
});
