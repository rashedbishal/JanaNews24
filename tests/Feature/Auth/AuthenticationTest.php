<?php

use App\Domains\Identity\Models\User;
use Laravel\Fortify\Contracts\TwoFactorAuthenticationProvider;
use PragmaRX\Google2FA\Google2FA;

test('login screen can be rendered', function () {
    $response = $this->get(route('login'));

    $response->assertOk()->assertInertia(fn ($page) => $page->component('admin/auth/login'));
});

test('staff can authenticate using email and record their last login', function () {
    $user = User::factory()->create();

    $response = $this->post(route('login.store'), [
        'login' => $user->email,
        'password' => 'password',
    ]);

    $this->assertAuthenticated();
    $response->assertRedirect(route('admin.dashboard', absolute: false));
    expect($user->fresh()->last_login_at)->not->toBeNull();
});

test('staff can authenticate using phone', function () {
    $user = User::factory()->create([
        'email' => null,
        'email_verified_at' => null,
        'phone' => '+8801700000000',
    ]);

    $this->post(route('login.store'), [
        'login' => $user->phone,
        'password' => 'password',
    ])->assertRedirect(route('admin.dashboard', absolute: false));

    $this->assertAuthenticatedAs($user);

    $this->get(route('admin.dashboard'))->assertOk();
});

test('inactive staff cannot authenticate', function () {
    $user = User::factory()->create(['is_active' => false]);

    $this->post(route('login.store'), [
        'login' => $user->email,
        'password' => 'password',
    ])->assertSessionHasErrors(['login' => trans('auth.failed')]);

    $this->assertGuest();
});

test('deactivated staff are logged out of their current admin session', function () {
    $user = User::factory()->create();

    $this->actingAs($user);
    $user->update(['is_active' => false]);

    $this->get(route('admin.dashboard'))
        ->assertRedirect(route('login'));

    $this->assertGuest();
});

test('soft deleted staff cannot authenticate', function () {
    $user = User::factory()->create();
    $user->delete();

    $this->post(route('login.store'), [
        'login' => $user->email,
        'password' => 'password',
    ])->assertSessionHasErrors(['login' => trans('auth.failed')]);

    $this->assertGuest();
});

test('invalid passwords use the same generic login error', function () {
    $user = User::factory()->create();

    $this->post(route('login.store'), [
        'login' => $user->email,
        'password' => 'wrong-password',
    ])->assertSessionHasErrors(['login' => trans('auth.failed')]);
});

test('users can logout', function () {
    $user = User::factory()->create();

    $response = $this->actingAs($user)->post(route('logout'));

    $response->assertRedirect(route('public.home'));

    $this->assertGuest();
});

test('login failures are rate limited by identifier and IP', function () {
    $user = User::factory()->create();

    foreach (range(1, 5) as $attempt) {
        $this->post(route('login.store'), [
            'login' => $user->email,
            'password' => 'wrong-password',
        ]);
    }

    $this->post(route('login.store'), [
        'login' => $user->email,
        'password' => 'wrong-password',
    ])->assertTooManyRequests();
});

test('two factor challenge authenticates an enabled staff account', function () {
    $user = User::factory()->create();
    $provider = app(TwoFactorAuthenticationProvider::class);
    $secret = $provider->generateSecretKey();

    $user->forceFill([
        'two_factor_secret' => encrypt($secret),
        'two_factor_recovery_codes' => encrypt(json_encode([], JSON_THROW_ON_ERROR)),
        'two_factor_confirmed_at' => now(),
    ])->save();

    $this->post(route('login.store'), [
        'login' => $user->email,
        'password' => 'password',
    ])->assertRedirect(route('two-factor.login'));

    $code = app(Google2FA::class)->getCurrentOtp($secret);

    $this->post(route('two-factor.login.store'), ['code' => $code])
        ->assertRedirect(route('admin.dashboard', absolute: false));

    $this->assertAuthenticatedAs($user);
});
