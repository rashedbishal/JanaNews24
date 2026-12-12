<?php

use App\Domains\Identity\Models\Role;
use App\Domains\Identity\Models\User;
use App\Domains\Media\Models\ExternalVideo;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RolePermissionSeeder;
use Database\Seeders\RoleSeeder;

beforeEach(function (): void {
    $this->seed([
        PermissionSeeder::class,
        RoleSeeder::class,
        RolePermissionSeeder::class,
    ]);

    $user = User::factory()->create();
    $user->roles()->attach(
        Role::query()->where('name', 'reporter')->firstOrFail(),
        ['assigned_at' => now()],
    );
    $this->actingAs($user);
});

it('creates and then reuses a canonical YouTube video record', function (): void {
    $this->postJson(route('admin.external-videos.resolve'), [
        'url' => 'https://youtu.be/abc_123?t=12',
    ])
        ->assertCreated()
        ->assertJsonPath('provider', 'youtube')
        ->assertJsonPath('provider_video_id', 'abc_123')
        ->assertJsonPath('embed_url', 'https://www.youtube-nocookie.com/embed/abc_123');

    $this->postJson(route('admin.external-videos.resolve'), [
        'url' => 'https://www.youtube.com/watch?v=abc_123',
    ])
        ->assertOk()
        ->assertJsonPath('provider_video_id', 'abc_123');

    expect(ExternalVideo::query()->count())->toBe(1);
});

it('resolves Facebook videos and rejects unsupported or deceptive hosts', function (): void {
    $this->postJson(route('admin.external-videos.resolve'), [
        'url' => 'https://www.facebook.com/watch/?v=1234567',
    ])
        ->assertCreated()
        ->assertJsonPath('provider', 'facebook')
        ->assertJsonPath('provider_video_id', '1234567');

    $this->postJson(route('admin.external-videos.resolve'), [
        'url' => 'https://facebook.com.attacker.example/watch/?v=1234567',
    ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('url');
});

it('requires the article creation permission', function (): void {
    $user = User::factory()->create();
    $user->roles()->attach(
        Role::query()->where('name', 'photographer')->firstOrFail(),
        ['assigned_at' => now()],
    );

    $this->actingAs($user)
        ->postJson(route('admin.external-videos.resolve'), [
            'url' => 'https://youtu.be/abc_123',
        ])
        ->assertForbidden();
});
