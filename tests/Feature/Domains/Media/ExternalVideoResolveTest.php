<?php

use App\Domains\Audit\Models\AuditLog;
use App\Domains\Identity\Enums\AdminPermission;
use App\Domains\Identity\Models\User;
use App\Domains\Media\Models\ExternalVideo;
use Illuminate\Support\Facades\DB;

beforeEach(function (): void {
    $user = User::factory()->create();
    grantVideoPermissions($user, [
        AdminPermission::VideosView,
        AdminPermission::VideosCreate,
        AdminPermission::VideosEdit,
    ]);
    $this->actingAs($user);
});

function grantVideoPermissions(User $user, array $permissions): void
{
    $values = AdminPermission::withDependencies(
        array_map(
            static fn (AdminPermission $permission): AdminPermission => $permission,
            $permissions,
        ),
    );
    DB::table('user_permissions')->insert(
        array_map(
            static fn (string $permission): array => [
                'user_id' => $user->getKey(),
                'permission' => $permission,
                'created_at' => now(),
            ],
            $values,
        ),
    );
}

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

it('allows every active staff member to resolve approved provider videos', function (): void {
    $user = User::factory()->create();
    grantVideoPermissions($user, [AdminPermission::VideosCreate]);

    $this->actingAs($user)
        ->postJson(route('admin.external-videos.resolve'), [
            'url' => 'https://youtu.be/abc_123',
        ])
        ->assertCreated()
        ->assertJsonPath('provider', 'youtube');
});

it('allows article editors without a video-specific permission to resolve videos', function (): void {
    $user = User::factory()->create();
    grantVideoPermissions($user, [AdminPermission::ArticlesCreate]);

    $this->actingAs($user)
        ->postJson(route('admin.external-videos.resolve'), [
            'url' => 'https://youtu.be/abc_123',
        ])
        ->assertCreated();
});

it('allows all active staff to manage videos and audits metadata updates', function (): void {
    $reporter = User::factory()->create();
    grantVideoPermissions($reporter, [AdminPermission::VideosView]);

    $this->actingAs($reporter)
        ->get(route('admin.external-videos.index'))
        ->assertOk();

    $videoEditor = User::factory()->create();
    grantVideoPermissions($videoEditor, [
        AdminPermission::VideosView,
        AdminPermission::VideosCreate,
        AdminPermission::VideosEdit,
    ]);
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
