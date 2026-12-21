<?php

use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Enums\AdminPermission;
use App\Domains\Identity\Models\User;
use App\Domains\Media\Enums\GalleryStatus;
use App\Domains\Media\Enums\MediaType;
use App\Domains\Media\Jobs\GenerateImageVariants;
use App\Domains\Media\Models\ExternalVideo;
use App\Domains\Media\Models\Gallery;
use App\Domains\Media\Models\GalleryItem;
use App\Domains\Media\Models\Media;
use App\Domains\Media\Models\MediaUploadSession;
use Database\Seeders\SiteSettingSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

uses(TestCase::class, RefreshDatabase::class);

function auditMediaStaff(): User
{
    return grantAdminPermissions(
        User::factory()->create(),
        AdminPermission::MediaView,
        AdminPermission::MediaUpload,
        AdminPermission::MediaEdit,
        AdminPermission::MediaDelete,
        AdminPermission::GalleriesView,
        AdminPermission::GalleriesCreate,
        AdminPermission::GalleriesEdit,
        AdminPermission::GalleriesDelete,
        AdminPermission::GalleriesPublish,
        AdminPermission::GalleriesArchive,
        AdminPermission::GalleryItemsAdd,
        AdminPermission::GalleryItemsEdit,
        AdminPermission::GalleryItemsRemove,
        AdminPermission::GalleryItemsReorder,
        AdminPermission::VideosView,
        AdminPermission::VideosCreate,
        AdminPermission::VideosEdit,
        AdminPermission::VideosDelete,
    );
}

it('rejects unsupported image formats and renamed executable content', function (): void {
    if (! env('RUN_AUDIT_TESTS')) {
        $this->markTestSkipped('Chunk 57 audit tests are gated.');
    }

    $this->seed(SiteSettingSeeder::class);
    $staff = auditMediaStaff();
    Storage::fake('media');

    $this->actingAs($staff)
        ->post(route('admin.media.store'), [
            'type' => 'image',
            'files' => [
                UploadedFile::fake()->createWithContent('payload.jpg', '<?php echo "not an image";'),
            ],
        ])
        ->assertSessionHasErrors('files.0');

    $this->actingAs($staff)
        ->post(route('admin.media.store'), [
            'type' => 'video',
            'files' => [
                UploadedFile::fake()->createWithContent('payload.mov', "\x00\x00\x00\x18ftypqt"),
            ],
        ])
        ->assertSessionHasErrors('files.0');

    expect(Media::query()->count())->toBe(0)
        ->and(Storage::disk('media')->allFiles())->toBe([]);
})->skip(fn (): bool => env('RUN_AUDIT_TESTS') !== '1');

it('rejects duplicate and conflicting chunk retries without changing the session', function (): void {
    if (! env('RUN_AUDIT_TESTS')) {
        $this->markTestSkipped('Chunk 57 audit tests are gated.');
    }

    $this->seed(SiteSettingSeeder::class);
    $staff = auditMediaStaff();
    $chunkSize = (int) config('media.min_chunk_bytes');

    $uploadId = $this->actingAs($staff)
        ->postJson(route('admin.media.uploads.init'), [
            'type' => 'video',
            'name' => 'audit.mp4',
            'size' => $chunkSize,
            'mime' => 'video/mp4',
            'chunk_size' => $chunkSize,
            'total_chunks' => 1,
        ])
        ->assertCreated()
        ->json('upload_id');

    $this->call(
        'PUT',
        route('admin.media.uploads.chunk', ['upload' => $uploadId, 'index' => 0]),
        [],
        [],
        [],
        ['CONTENT_TYPE' => 'application/octet-stream', 'HTTP_ACCEPT' => 'application/json'],
        str_repeat('a', $chunkSize),
    )->assertOk();

    $this->call(
        'PUT',
        route('admin.media.uploads.chunk', ['upload' => $uploadId, 'index' => 0]),
        [],
        [],
        [],
        ['CONTENT_TYPE' => 'application/octet-stream', 'HTTP_ACCEPT' => 'application/json'],
        str_repeat('b', $chunkSize),
    )->assertUnprocessable()->assertJsonValidationErrors('chunk');

    $session = MediaUploadSession::query()->findOrFail($uploadId);
    expect($session->status)->toBe(MediaUploadSession::STATUS_PENDING)
        ->and($session->received_chunks)->toBe([0]);
})->skip(fn (): bool => env('RUN_AUDIT_TESTS') !== '1');

it('blocks another user from status, chunk, complete and cancel operations', function (): void {
    if (! env('RUN_AUDIT_TESTS')) {
        $this->markTestSkipped('Chunk 57 audit tests are gated.');
    }

    $this->seed(SiteSettingSeeder::class);
    $owner = auditMediaStaff();
    $chunkSize = (int) config('media.min_chunk_bytes');

    $uploadId = $this->actingAs($owner)
        ->postJson(route('admin.media.uploads.init'), [
            'type' => 'video',
            'name' => 'owner-only.mp4',
            'size' => $chunkSize,
            'mime' => 'video/mp4',
            'chunk_size' => $chunkSize,
            'total_chunks' => 1,
        ])
        ->assertCreated()
        ->json('upload_id');

    $other = auditMediaStaff();

    $this->actingAs($other)
        ->getJson(route('admin.media.uploads.show', $uploadId))
        ->assertNotFound();

    $this->actingAs($other)
        ->postJson(route('admin.media.uploads.complete', $uploadId))
        ->assertNotFound();

    $this->actingAs($other)
        ->deleteJson(route('admin.media.uploads.destroy', $uploadId))
        ->assertNotFound();
})->skip(fn (): bool => env('RUN_AUDIT_TESTS') !== '1');

it('keeps missing chunks pending and completes only with every exact chunk', function (): void {
    if (! env('RUN_AUDIT_TESTS')) {
        $this->markTestSkipped('Chunk 57 audit tests are gated.');
    }

    $this->seed(SiteSettingSeeder::class);
    $staff = auditMediaStaff();
    $chunkSize = (int) config('media.min_chunk_bytes');

    $uploadId = $this->actingAs($staff)
        ->postJson(route('admin.media.uploads.init'), [
            'type' => 'video',
            'name' => 'missing.mp4',
            'size' => $chunkSize + 1,
            'mime' => 'video/mp4',
            'chunk_size' => $chunkSize,
            'total_chunks' => 2,
        ])
        ->assertCreated()
        ->json('upload_id');

    $this->postJson(route('admin.media.uploads.complete', $uploadId))
        ->assertUnprocessable()
        ->assertJsonValidationErrors('upload');

    expect(MediaUploadSession::query()->findOrFail($uploadId)->status)
        ->toBe(MediaUploadSession::STATUS_PENDING);
})->skip(fn (): bool => env('RUN_AUDIT_TESTS') !== '1');

it('covers gallery lifecycle without creating a server error', function (): void {
    if (! env('RUN_AUDIT_TESTS')) {
        $this->markTestSkipped('Chunk 57 audit tests are gated.');
    }

    $this->seed(SiteSettingSeeder::class);
    $staff = auditMediaStaff();
    $image = Media::factory()->create(['media_type' => MediaType::Image]);

    $this->actingAs($staff)
        ->post(route('admin.galleries.store'), [
            'title' => 'Audit gallery',
            'slug' => 'audit-gallery',
            'description' => '',
            'cover_media_id' => $image->getKey(),
        ])
        ->assertRedirect();

    $gallery = Gallery::query()->where('slug', 'audit-gallery')->sole();

    $this->post(route('admin.galleries.items.store', $gallery), [
        'media_ids' => [$image->getKey()],
    ])->assertRedirect();

    $this->post(route('admin.galleries.publish', $gallery))->assertRedirect();
    expect($gallery->fresh()->status)->toBe(GalleryStatus::Published);

    $this->post(route('admin.galleries.archive', $gallery))->assertRedirect();
    expect($gallery->fresh()->status)->toBe(GalleryStatus::Archived);

    $this->delete(route('admin.galleries.destroy', $gallery))->assertRedirect();
    expect(Gallery::withTrashed()->find($gallery->getKey()) !== null)->toBeTrue();
})->skip(fn (): bool => env('RUN_AUDIT_TESTS') !== '1');

it('rejects cross-gallery item updates and removals', function (): void {
    if (! env('RUN_AUDIT_TESTS')) {
        $this->markTestSkipped('Chunk 57 audit tests are gated.');
    }

    $staff = auditMediaStaff();
    $first = Gallery::query()->create([
        'title' => 'First gallery',
        'slug' => 'first-gallery',
        'created_by' => $staff->getKey(),
        'status' => GalleryStatus::Draft->value,
    ]);
    $second = Gallery::query()->create([
        'title' => 'Second gallery',
        'slug' => 'second-gallery',
        'created_by' => $staff->getKey(),
        'status' => GalleryStatus::Draft->value,
    ]);
    $image = Media::factory()->create(['media_type' => MediaType::Image]);
    $item = GalleryItem::query()->create([
        'gallery_id' => $first->getKey(),
        'media_id' => $image->getKey(),
        'display_order' => 1,
    ]);

    $this->actingAs($staff)
        ->patch(route('admin.galleries.items.update', [
            'gallery' => $second,
            'item' => $item,
        ]), ['caption' => 'Wrong gallery'])
        ->assertNotFound();

    $this->actingAs($staff)
        ->delete(route('admin.galleries.items.destroy', [
            'gallery' => $second,
            'item' => $item,
        ]))
        ->assertNotFound();
})->skip(fn (): bool => env('RUN_AUDIT_TESTS') !== '1');

it('parses YouTube and Facebook safely and rejects deceptive hosts', function (): void {
    if (! env('RUN_AUDIT_TESTS')) {
        $this->markTestSkipped('Chunk 57 audit tests are gated.');
    }

    $staff = auditMediaStaff();

    $this->actingAs($staff)
        ->postJson(route('admin.external-videos.resolve'), [
            'url' => 'https://youtu.be/abc_123',
        ])
        ->assertCreated()
        ->assertJsonPath('provider', 'youtube');

    $this->actingAs($staff)
        ->postJson(route('admin.external-videos.resolve'), [
            'url' => 'https://facebook.com.attacker.example/watch/?v=123456',
        ])
        ->assertUnprocessable();

    $this->actingAs($staff)
        ->postJson(route('admin.external-videos.resolve'), [
            'url' => 'javascript:alert(1)',
        ])
        ->assertUnprocessable();
})->skip(fn (): bool => env('RUN_AUDIT_TESTS') !== '1');

it('soft-deletes external videos and restores them on re-resolution', function (): void {
    if (! env('RUN_AUDIT_TESTS')) {
        $this->markTestSkipped('Chunk 57 audit tests are gated.');
    }

    $staff = auditMediaStaff();
    $video = ExternalVideo::query()->create([
        'provider' => 'youtube',
        'provider_video_id' => 'restore_123',
        'original_url' => 'https://www.youtube.com/watch?v=restore_123',
        'embed_url' => 'https://www.youtube-nocookie.com/embed/restore_123',
        'title' => 'Restore test',
        'created_by' => $staff->getKey(),
    ]);

    $this->actingAs($staff)
        ->delete(route('admin.external-videos.destroy', $video))
        ->assertRedirect();

    expect(ExternalVideo::query()->find($video->getKey()))->toBeNull();

    $this->actingAs($staff)
        ->postJson(route('admin.external-videos.resolve'), [
            'url' => 'https://youtu.be/restore_123',
        ])
        ->assertOk()
        ->assertJsonPath('provider_video_id', 'restore_123');

    expect(ExternalVideo::query()->find($video->getKey()))->not->toBeNull();
})->skip(fn (): bool => env('RUN_AUDIT_TESTS') !== '1');

it('refuses deletion of media referenced by a completed upload session', function (): void {
    if (! env('RUN_AUDIT_TESTS')) {
        $this->markTestSkipped('Chunk 57 audit tests are gated.');
    }

    $this->seed(SiteSettingSeeder::class);
    $staff = auditMediaStaff();
    $media = Media::factory()->create(['media_type' => MediaType::Image]);

    MediaUploadSession::query()->create([
        'id' => (string) Str::uuid(),
        'user_id' => $staff->getKey(),
        'type' => MediaType::Image->value,
        'original_name' => 'completed-upload.jpg',
        'declared_size' => 123,
        'chunk_size' => 123,
        'total_chunks' => 1,
        'received_chunks' => [0],
        'status' => MediaUploadSession::STATUS_COMPLETED,
        'media_id' => $media->getKey(),
        'expires_at' => now()->addHour(),
    ]);

    $this->actingAs($staff)
        ->delete(route('admin.media.destroy', $media))
        ->assertSessionHasErrors('media');

    expect($media->fresh())->not->toBeNull();
})->skip(fn (): bool => env('RUN_AUDIT_TESTS') !== '1');

it('refuses deletion of an external video used by an article', function (): void {
    if (! env('RUN_AUDIT_TESTS')) {
        $this->markTestSkipped('Chunk 57 audit tests are gated.');
    }

    $staff = auditMediaStaff();
    $video = ExternalVideo::query()->create([
        'provider' => 'youtube',
        'provider_video_id' => 'article_use_123',
        'original_url' => 'https://www.youtube.com/watch?v=article_use_123',
        'embed_url' => 'https://www.youtube-nocookie.com/embed/article_use_123',
        'title' => 'Used video',
        'created_by' => $staff->getKey(),
    ]);
    $article = Article::factory()->create();

    DB::table('article_media')->insert([
        'article_id' => $article->getKey(),
        'media_id' => null,
        'external_video_id' => $video->getKey(),
        'display_order' => 0,
        'created_at' => now(),
    ]);

    $this->actingAs($staff)
        ->delete(route('admin.external-videos.destroy', $video))
        ->assertSessionHasErrors('external_video');

    expect($video->fresh())->not->toBeNull();
})->skip(fn (): bool => env('RUN_AUDIT_TESTS') !== '1');

it('does not store a 1024 JPEG variant when the variant job is required to produce WebP only', function (): void {
    if (! env('RUN_AUDIT_TESTS')) {
        $this->markTestSkipped('Chunk 57 audit tests are gated.');
    }

    $this->seed(SiteSettingSeeder::class);
    $staff = auditMediaStaff();
    Queue::fake();
    Storage::fake('media');

    $image = imagecreatetruecolor(1600, 900);
    ob_start();
    if ($image === false || ! imagejpeg($image, null, 90)) {
        if ($image !== false) {
            imagedestroy($image);
        }
        ob_end_clean();
        $this->fail('Could not create audit JPEG fixture.');
    }
    imagedestroy($image);
    $jpeg = (string) ob_get_clean();

    $this->actingAs($staff)
        ->post(route('admin.media.store'), [
            'type' => 'image',
            'files' => [
                UploadedFile::fake()->createWithContent('audit.jpg', $jpeg),
            ],
        ])
        ->assertRedirect();

    Queue::assertPushed(GenerateImageVariants::class);

    $media = Media::query()->where('original_name', 'audit.jpg')->first();
    (new GenerateImageVariants((int) $media->getKey()))->handle();
    $media->refresh();

    expect($media)->not->toBeNull()
        ->and($media->file_extension)->toBe('webp')
        ->and($media->variants)->not->toHaveKey('1024_jpeg');
})->skip(fn (): bool => env('RUN_AUDIT_TESTS') !== '1');
