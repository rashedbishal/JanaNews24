<?php

use App\Domains\Audit\Models\AuditLog;
use App\Domains\Identity\Models\User;
use Illuminate\Support\Facades\Hash;
use Inertia\Testing\AssertableInertia as Assert;

test('combined personal settings page includes password rules without confirmation data', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->get(route('admin.personal-settings.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/personal-settings/index')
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
        ->assertRedirect(route('admin.personal-settings.index'));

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

test('legacy profile and appearance paths lead to the combined settings page', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->get(route('admin.settings.profile.edit'))
        ->assertRedirect(route('admin.personal-settings.index'));

    $this->get(route('admin.settings.appearance.edit'))
        ->assertRedirect(route('admin.personal-settings.index'));
});
