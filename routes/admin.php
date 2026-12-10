<?php

use App\Http\Controllers\Settings\ProfileController;
use App\Http\Controllers\Settings\SecurityController;
use App\Http\Middleware\EnsureStaffEmailIsVerified;
use App\Http\Middleware\EnsureStaffIsActive;
use Illuminate\Auth\Middleware\RequirePassword;
use Illuminate\Support\Facades\Route;

Route::middleware([EnsureStaffIsActive::class, 'auth', EnsureStaffEmailIsVerified::class])->group(function (): void {
    Route::inertia('/', 'admin/dashboard')->name('dashboard');

    Route::redirect('/settings', '/admin/settings/profile')->name('settings.index');

    Route::get('/settings/profile', [ProfileController::class, 'edit'])->name('settings.profile.edit');
    Route::patch('/settings/profile', [ProfileController::class, 'update'])->name('settings.profile.update');

    Route::get('/settings/security', [SecurityController::class, 'edit'])
        ->middleware(RequirePassword::class)
        ->name('settings.security.edit');
    Route::put('/settings/password', [SecurityController::class, 'update'])
        ->middleware('throttle:6,1')
        ->name('settings.password.update');

    Route::inertia('/settings/appearance', 'admin/settings/appearance')
        ->name('settings.appearance.edit');
});
