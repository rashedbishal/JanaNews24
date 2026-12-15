<?php

use App\Domains\Identity\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('confirm password screen can be rendered', function () {
    $user = User::factory()->create();

    $response = $this->actingAs($user)->get(route('password.confirm'));

    $response->assertOk();

    $response->assertInertia(fn (Assert $page) => $page
        ->component('admin/auth/confirm-password'),
    );
});

test('password confirmation requires authentication', function () {
    $response = $this->get(route('password.confirm'));

    $response->assertRedirect(route('login'));
});

test('a user can confirm their password and open security settings', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->get(route('admin.settings.security.edit'))
        ->assertRedirect(route('password.confirm'));

    $this->post(route('password.confirm.store'), ['password' => 'password'])
        ->assertRedirect(route('admin.settings.security.edit'))
        ->assertSessionHasNoErrors();

    $this->get(route('password.confirmation'))
        ->assertOk()
        ->assertJson(['confirmed' => true]);

    $this->get(route('admin.settings.security.edit'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('admin/settings/security'));
});

test('a wrong password is rejected during password confirmation', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->post(route('password.confirm.store'), ['password' => 'incorrect'])
        ->assertRedirect()
        ->assertSessionHasErrors('password');
});

test('a staff member can log in by phone and confirm their password', function () {
    $user = User::factory()->create([
        'email' => null,
        'phone' => '+8801700000001',
        'email_verified_at' => null,
    ]);

    $this->post(route('login'), [
        'login' => $user->phone,
        'password' => 'password',
    ])->assertRedirect('/admin');

    $this->post(route('password.confirm.store'), ['password' => 'password'])
        ->assertSessionHasNoErrors();

    $this->get(route('admin.settings.security.edit'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('admin/settings/security'));
});
