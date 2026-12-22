<?php

use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Identity\Models\User;

it('persists an authenticated staff locale and returns a localized flash message', function (): void {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->from(route('admin.dashboard'))
        ->patch(route('admin.locale.update'), ['locale' => 'en'])
        ->assertRedirect(route('admin.dashboard'))
        ->assertCookie('admin_locale', 'en')
        ->assertSessionHas('success', 'Language preference updated.');

    expect($user->fresh()->ui_locale)->toBe('en');
});

it('allows a guest to choose the staff login locale without persisting an account preference', function (): void {
    $this->from(route('login'))
        ->patch(route('admin.locale.update'), ['locale' => 'en'])
        ->assertRedirect(route('login'))
        ->assertCookie('admin_locale', 'en')
        ->assertSessionHas('success', 'Language preference updated.');
});

it('rejects locale values other than Bangla and English', function (): void {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->from(route('admin.dashboard'))
        ->patch(route('admin.locale.update'), ['locale' => 'fr'])
        ->assertRedirect(route('admin.dashboard'))
        ->assertSessionHasErrors('locale')
        ->assertCookieMissing('admin_locale');
});

it('prefers the staff account locale to the guest locale cookie', function (): void {
    $user = User::factory()->create(['ui_locale' => 'en']);

    $this->actingAs($user)
        ->withCookie('admin_locale', 'bn')
        ->get(route('admin.dashboard'))
        ->assertInertia(fn ($page) => $page
            ->where('adminLocale', 'en')
            ->where('dayPeriods', config('jananews.day_periods')));
});

it('uses the guest cookie on staff login and ignores it on the public site', function (): void {
    $this->withCookie('admin_locale', 'en')
        ->get(route('login'))
        ->assertInertia(fn ($page) => $page
            ->component('admin/auth/login')
            ->where('adminLocale', 'en'));

    $this->withCookie('admin_locale', 'en')
        ->get(route('public.home'))
        ->assertInertia(fn ($page) => $page->where('adminLocale', 'bn'));

    expect(app()->getLocale())->toBe('bn');
});

it('returns enum labels in the active application locale', function (): void {
    app()->setLocale('bn');
    expect(ArticleStatus::Archived->label())->toBe('আর্কাইভ করা');

    app()->setLocale('en');
    expect(ArticleStatus::Archived->label())->toBe('Archived');
});
