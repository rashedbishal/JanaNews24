<?php

use App\Domains\Audit\Models\AuditLog;
use App\Domains\Identity\Models\User;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;

test('password settings page is displayed without password confirmation', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->get(route('admin.settings.password.edit'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/settings/password')
            ->has('passwordRules'));
});

test('password can be updated using the current password', function () {
    $user = User::factory()->create();

    $response = $this
        ->actingAs($user)
        ->from(route('admin.settings.password.edit'))
        ->put(route('admin.settings.password.update'), [
            'current_password' => 'password',
            'password' => 'new-password',
            'password_confirmation' => 'new-password',
        ]);

    $response
        ->assertSessionHasNoErrors()
        ->assertRedirect(route('admin.settings.password.edit'));

    expect(Hash::check('new-password', $user->refresh()->password))->toBeTrue();
    expect(AuditLog::query()->where('action', 'profile.password_changed')->exists())
        ->toBeTrue();
});

test('password update requires the correct current password', function () {
    $user = User::factory()->create();

    $this
        ->actingAs($user)
        ->from(route('admin.settings.password.edit'))
        ->put(route('admin.settings.password.update'), [
            'current_password' => 'wrong-password',
            'password' => 'new-password',
            'password_confirmation' => 'new-password',
        ])
        ->assertSessionHasErrors('current_password')
        ->assertRedirect(route('admin.settings.password.edit'));
});

test('profile and appearance settings remain available', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->get(route('admin.settings.profile.edit'))
        ->assertOk();

    $this->get(route('admin.settings.appearance.edit'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/settings/appearance'));
});
