<?php

use App\Domains\Identity\Models\User;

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
