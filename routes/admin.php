<?php

use App\Domains\Identity\Http\Controllers\Admin\RoleController;
use App\Domains\Identity\Http\Controllers\Admin\UserController;
use App\Domains\Identity\Http\Controllers\Admin\UserStatusController;
use App\Http\Controllers\Settings\ProfileController;
use App\Http\Controllers\Settings\SecurityController;
use App\Http\Middleware\EnsureStaffEmailIsVerified;
use App\Http\Middleware\EnsureStaffIsActive;
use Illuminate\Auth\Middleware\RequirePassword;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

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

    Route::middleware('can:users.manage')->prefix('users')->name('users.')->group(function (): void {
        Route::get('/', [UserController::class, 'index'])->name('index');
        Route::get('/create', [UserController::class, 'create'])->name('create');
        Route::post('/', [UserController::class, 'store'])->name('store');
        Route::get('/{user}/edit', [UserController::class, 'edit'])->name('edit');
        Route::put('/{user}', [UserController::class, 'update'])->name('update');
        Route::patch('/{user}/activate', [UserStatusController::class, 'activate'])->name('activate');
        Route::patch('/{user}/deactivate', [UserStatusController::class, 'deactivate'])->name('deactivate');
    });

    Route::middleware('can:roles.manage')->prefix('roles')->name('roles.')->group(function (): void {
        Route::get('/', [RoleController::class, 'index'])->name('index');
        Route::get('/{role}/edit', [RoleController::class, 'edit'])->name('edit');
        Route::put('/{role}', [RoleController::class, 'update'])->name('update');
    });

    Route::get('/_kit', static function (Request $request) {
        abort_unless(app()->isLocal(), 404);

        return Inertia::render('admin/_kit', [
            'sortableOrder' => $request->session()->get(
                'admin_ui_kit_sortable_order',
                ['lead', 'latest', 'sports'],
            ),
        ]);
    })->name('_kit');
    Route::post('/_kit/reorder', static function (Request $request) {
        abort_unless(app()->isLocal(), 404);

        $validated = $request->validate([
            'order' => ['required', 'array', 'size:3'],
            'order.*' => ['required', 'string', 'distinct', 'in:lead,latest,sports'],
        ]);

        $request->session()->put('admin_ui_kit_sortable_order', $validated['order']);

        return to_route('admin._kit')->with('success', 'পুনর্বিন্যাসের ডেমো অনুরোধ গ্রহণ করা হয়েছে।');
    })->name('_kit.reorder');
});
