<?php

use App\Domains\Readers\Http\Controllers\Public\ReaderAccountController;
use App\Domains\Readers\Http\Controllers\Public\ReaderAuthController;
use App\Domains\Readers\Http\Controllers\Public\ReaderBookmarksController;
use App\Domains\Readers\Http\Controllers\Public\ReaderCodeController;
use App\Domains\Readers\Http\Controllers\Public\ReaderPasswordController;
use App\Domains\Readers\Http\Controllers\Public\ReaderVerificationController;
use Illuminate\Support\Facades\Route;

Route::middleware('guest:reader')->group(function (): void {
    Route::get('/register', [ReaderAuthController::class, 'registerForm'])->name('register');
    Route::post('/register', [ReaderAuthController::class, 'store'])
        ->middleware('throttle:5,1')
        ->name('register.store');

    Route::get('/login', [ReaderAuthController::class, 'loginForm'])->name('login');
    Route::post('/login', [ReaderAuthController::class, 'authenticate'])
        ->middleware('throttle:5,1')
        ->name('login.store');

    Route::get('/verify-code', [ReaderCodeController::class, 'show'])
        ->name('verification.code');
    Route::post('/verify-code', [ReaderCodeController::class, 'verify'])
        ->middleware('throttle:10,1')
        ->name('verification.code.verify');
    Route::post('/verify-code/resend', [ReaderCodeController::class, 'resend'])
        ->middleware('throttle:5,1')
        ->name('verification.code.resend');
    Route::post('/verify-code/cancel', [ReaderCodeController::class, 'cancel'])
        ->name('verification.code.cancel');

    Route::get('/forgot-password', [ReaderPasswordController::class, 'forgotForm'])
        ->name('password.request');
    Route::post('/forgot-password', [ReaderPasswordController::class, 'sendResetLink'])
        ->middleware('throttle:3,1')
        ->name('password.email');
    Route::get('/reset-password/{token}', [ReaderPasswordController::class, 'resetForm'])
        ->name('password.reset');
    Route::post('/reset-password', [ReaderPasswordController::class, 'updatePassword'])
        ->middleware('throttle:5,1')
        ->name('password.update');
});

Route::get('/verify-email/{id}/{hash}', [ReaderVerificationController::class, 'verify'])
    ->middleware(['signed', 'throttle:6,1'])
    ->name('verification.verify');

Route::middleware('auth:reader')->group(function (): void {
    Route::post('/logout', [ReaderAuthController::class, 'logout'])->name('logout');
    Route::get('/verify-email', [ReaderVerificationController::class, 'notice'])
        ->name('verification.notice');
    Route::post('/email/verification-notification', [ReaderVerificationController::class, 'resend'])
        ->middleware('throttle:6,1')
        ->name('verification.send');

    Route::get('/', [ReaderAccountController::class, 'show'])->name('account');
    Route::patch('/', [ReaderAccountController::class, 'update'])->name('account.update');
    Route::put('/password', [ReaderAccountController::class, 'updatePassword'])
        ->name('account.password.update');
    Route::get('/bookmarks', [ReaderBookmarksController::class, 'index'])
        ->name('bookmarks.index');
});
