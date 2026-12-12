<?php

use App\Domains\Audit\Models\AuditLog;
use App\Domains\Identity\Models\Role;
use App\Domains\Identity\Models\User;
use App\Domains\Identity\Services\PermissionResolver;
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
    app(PermissionResolver::class)->forgetForUser($user);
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

it('allows video managers to resolve approved provider videos', function (): void {
    $user = User::factory()->create();
    $user->roles()->attach(
        Role::query()->where('name', 'video_editor')->firstOrFail(),
        ['assigned_at' => now()],
    );
    app(PermissionResolver::class)->forgetForUser($user);

    $this->actingAs($user)
        ->postJson(route('admin.external-videos.resolve'), [
            'url' => 'https://youtu.be/abc_123',
        ])
        ->assertCreated()
        ->assertJsonPath('provider', 'youtube');
});

it('denies resolving videos to staff without either permission', function (): void {
    $user = User::factory()->create();
    app(PermissionResolver::class)->forgetForUser($user);

    $this->actingAs($user)
        ->postJson(route('admin.external-videos.resolve'), [
            'url' => 'https://youtu.be/abc_123',
        ])
        ->assertForbidden();
});

it('restricts video management and audits metadata updates', function (): void {
    $reporter = User::factory()->create();
    $reporter->roles()->attach(
        Role::query()->where('name', 'reporter')->firstOrFail(),
        ['assigned_at' => now()],
    );
    app(PermissionResolver::class)->forgetForUser($reporter);

    $this->actingAs($reporter)
        ->get(route('admin.external-videos.index'))
        ->assertForbidden();

    $videoEditor = User::factory()->create();
    $videoEditor->roles()->attach(
        Role::query()->where('name', 'video_editor')->firstOrFail(),
        ['assigned_at' => now()],
    );
    app(PermissionResolver::class)->forgetForUser($videoEditor);
    $video = ExternalVideo::query()->create([
        'provider' => 'youtube',
        'provider_video_id' => 'edit_123',
        'original_url' => 'https://www.youtube.com/watch?v=edit_123',
        'embed_url' => 'https://www.youtube-nocookie.com/embed/edit_123',
        'title' => 'পুরোনো শিরোনাম',
    ]);

    $this->actingAs($videoEditor)
        ->get(route('admin.external-videos.index'))
        ->assertOk();

    $this->post(route('admin.external-videos.store'), [
        'url' => 'https://youtu.be/new_123',
    ])->assertRedirect();

    $this->put(route('admin.external-videos.update', $video), [
        'title' => 'নতুন শিরোনাম',
        'description' => '',
        'caption' => 'ভিডিও ক্যাপশন',
        'credit' => '',
        'thumbnail_media_id' => null,
    ])->assertRedirect();

    expect($video->fresh()->title)->toBe('নতুন শিরোনাম')
        ->and(AuditLog::query()
            ->where('action', 'external_video.updated')
            ->exists())->toBeTrue()
        ->and(ExternalVideo::query()->where('provider_video_id', 'new_123')->exists())->toBeTrue();
});
