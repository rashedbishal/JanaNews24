<?php

use App\Domains\Readers\Models\Reader;
use App\Domains\Readers\Notifications\ReaderVerifyEmail;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Route;

test('reader registration signs in and sends the email verification link', function () {
    Notification::fake();

    $this->post(route('reader.register.store'), [
        'name' => 'Test Reader',
        'email' => 'reader@example.test',
        'password' => 'Password123!',
        'password_confirmation' => 'Password123!',
    ])->assertRedirect(route('reader.verification.notice'));

    $reader = Reader::query()->where('email', 'reader@example.test')->firstOrFail();

    $this->assertAuthenticatedAs($reader, 'reader');
    expect($reader->email_verified_at)->toBeNull();
    Notification::assertSentTo($reader, ReaderVerifyEmail::class);
});

test('verified readers can log in with their password and remember choice', function () {
    $reader = Reader::factory()->create(['email_verified_at' => now()]);

    $this->post(route('reader.login.store'), [
        'email' => $reader->email,
        'password' => 'password',
        'remember' => true,
    ])->assertRedirect(route('reader.account'));

    $this->assertAuthenticatedAs($reader, 'reader');
});

test('retired authentication URLs return not found', function () {
    $this->get('/admin/two-factor-challenge')->assertNotFound();
    $this->post('/admin/user/two-factor-authentication')->assertNotFound();
    $this->get('/account/verify-code')->assertNotFound();
    $this->get('/admin/user/confirm-password')->assertNotFound();
    $this->get('/admin/user/confirmed-password-status')->assertNotFound();
    $this->get('/admin/settings/security')->assertNotFound();

    expect(Route::has('two-factor.login'))
        ->toBeFalse()
        ->and(Route::has('password.confirm'))->toBeFalse()
        ->and(Route::has('reader.verification.code'))->toBeFalse();
});
