<?php

use App\Domains\Audit\Models\AuditLog;
use App\Domains\Identity\Models\User;

test('personal settings combines profile, password, and appearance settings', function () {
    $user = User::factory()->create();

    $response = $this
        ->actingAs($user)
        ->get(route('admin.personal-settings.index'));

    $response->assertOk()->assertInertia(fn ($page) => $page
        ->component('admin/personal-settings/index')
        ->has('profile')
        ->has('passwordRules'));
});

test('legacy profile settings path redirects to the combined page', function () {
    $user = User::factory()->create();

    $this->actingAs($user)
        ->get(route('admin.settings.profile.edit'))
        ->assertRedirect(route('admin.personal-settings.index'));
});

test('profile information can be updated', function () {
    $user = User::factory()->create();

    $response = $this
        ->actingAs($user)
        ->patch(route('admin.settings.profile.update'), [
            'name' => 'Test User',
            'email' => 'test@example.com',
            'phone' => null,
            'designation' => 'বার্তা সম্পাদক',
            'bio' => 'সম্পাদকীয় পরিচিতি',
        ]);

    $response
        ->assertSessionHasNoErrors()
        ->assertRedirect(route('admin.personal-settings.index'));

    $user->refresh();

    expect($user->name)->toBe('Test User');
    expect($user->email)->toBe('test@example.com');
    expect($user->designation)->toBe('বার্তা সম্পাদক');
    expect($user->bio)->toBe('সম্পাদকীয় পরিচিতি');
    expect($user->email_verified_at)->toBeNull();
    expect(AuditLog::query()->where('action', 'profile.updated')->exists())->toBeTrue();
});

test('email is stored in lowercase so the user can still log in', function () {
    $user = User::factory()->create();

    $this
        ->actingAs($user)
        ->patch(route('admin.settings.profile.update'), [
            'name' => 'Test User',
            'email' => 'Test@Example.com',
            'phone' => null,
            'designation' => null,
            'bio' => null,
        ])
        ->assertSessionHasNoErrors();

    expect($user->refresh()->email)->toBe('test@example.com');

    $this->post(route('logout'));

    $this->post(route('login.store'), [
        'login' => 'Test@Example.com',
        'password' => 'password',
    ]);

    $this->assertAuthenticatedAs($user);
});

test('email must be unique regardless of case', function () {
    User::factory()->create(['email' => 'taken@example.com']);

    $user = User::factory()->create();

    $response = $this
        ->actingAs($user)
        ->from(route('admin.settings.profile.edit'))
        ->patch(route('admin.settings.profile.update'), [
            'name' => 'Test User',
            'email' => 'Taken@Example.com',
            'phone' => null,
            'designation' => null,
            'bio' => null,
        ]);

    $response
        ->assertSessionHasErrors('email')
        ->assertRedirect(route('admin.settings.profile.edit'));
});

test('email verification status is unchanged when the email address is unchanged', function () {
    $user = User::factory()->create();

    $response = $this
        ->actingAs($user)
        ->patch(route('admin.settings.profile.update'), [
            'name' => 'Test User',
            'email' => $user->email,
            'phone' => $user->phone,
            'designation' => $user->designation,
            'bio' => $user->bio,
        ]);

    $response
        ->assertSessionHasNoErrors()
        ->assertRedirect(route('admin.personal-settings.index'));

    expect($user->refresh()->email_verified_at)->not->toBeNull();
});

test('staff cannot delete their own account', function () {
    $user = User::factory()->create();

    $this
        ->actingAs($user)
        ->delete('/admin/settings/profile')
        ->assertStatus(405);

    expect($user->fresh())->not->toBeNull();
});
