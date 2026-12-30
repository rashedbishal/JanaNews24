<?php

use App\Domains\Identity\Enums\AdminPermission;
use App\Domains\Identity\Models\User;
use App\Domains\Media\Actions\PruneMediaUploadSessions;
use App\Domains\Media\Models\Media;
use App\Domains\Media\Models\MediaUploadSession;
use App\Domains\Media\Services\MediaUploadStorage;
use App\Domains\Media\Services\UploadServerDiagnostics;
use App\Domains\Media\Support\DiskSpace;
use Database\Seeders\SiteSettingSeeder;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Symfony\Component\Process\Process;

beforeEach(function (): void {
    $this->seed(SiteSettingSeeder::class);
    $user = grantAdminPermissions(
        User::factory()->create(),
        AdminPermission::MediaUpload,
    );
    $this->actingAs($user);
});

it('stores resumable chunks and restricts session access to its owner', function (): void {
    $chunkSize = (int) config('media.min_chunk_bytes');
    $size = ($chunkSize * 2) + 17;
    $response = $this->postJson(route('admin.media.uploads.init'), [
        'type' => 'video',
        'name' => 'recording.mp4',
        'size' => $size,
        'mime' => 'video/mp4',
        'chunk_size' => $chunkSize,
        'total_chunks' => 3,
    ])->assertCreated();

    $uploadId = $response->json('upload_id');
    expect($uploadId)->toBeString();

    $this->call(
        'PUT',
        route('admin.media.uploads.chunk', ['upload' => $uploadId, 'index' => 0]),
        [],
        [],
        [],
        ['CONTENT_TYPE' => 'application/octet-stream', 'HTTP_ACCEPT' => 'application/json'],
        str_repeat('a', $chunkSize),
    )->assertOk()->assertJsonPath('remaining', 2);

    $this->getJson(route('admin.media.uploads.show', $uploadId))
        ->assertOk()
        ->assertJsonPath('status', MediaUploadSession::STATUS_PENDING)
        ->assertJsonPath('received', [0])
        ->assertJsonPath('declared_size', $size);

    $otherUser = grantAdminPermissions(
        User::factory()->create(),
        AdminPermission::MediaUpload,
    );
    $ownerId = Auth::id();
    $this->actingAs($otherUser)
        ->getJson(route('admin.media.uploads.show', $uploadId))
        ->assertNotFound();

    $this->actingAs(User::query()->findOrFail($ownerId))
        ->deleteJson(route('admin.media.uploads.destroy', $uploadId))
        ->assertOk()
        ->assertJsonPath('cancelled', true);

    expect(MediaUploadSession::query()->whereKey($uploadId)->exists())->toBeFalse()
        ->and(is_dir(app(MediaUploadStorage::class)->directory($uploadId)))->toBeFalse();
});

it('records parallel chunk writes without losing indexes', function (): void {
    if (! function_exists('proc_open')) {
        $this->markTestSkipped('proc_open is unavailable.');
    }

    $chunkSize = (int) config('media.min_chunk_bytes');
    $uploadId = (string) Str::uuid();
    $userId = (int) Auth::id();
    MediaUploadSession::query()->create([
        'id' => $uploadId,
        'user_id' => $userId,
        'type' => 'video',
        'original_name' => 'parallel.mp4',
        'declared_size' => $chunkSize * 3,
        'chunk_size' => $chunkSize,
        'total_chunks' => 3,
        'received_chunks' => [],
        'status' => MediaUploadSession::STATUS_PENDING,
        'expires_at' => now()->addHour(),
    ]);
    app(MediaUploadStorage::class)->ensureSessionDirectory($uploadId);
    DB::commit();

    $processes = [];
    foreach ([0, 1, 2] as $index) {
        $process = new Process(
            [
                PHP_BINARY,
                base_path('tests/Support/store-media-chunk.php'),
                $uploadId,
                (string) $userId,
                (string) $index,
            ],
            base_path(),
            [
                'APP_ENV' => 'testing',
                'DB_CONNECTION' => 'mysql',
                'DB_DATABASE' => (string) config('database.connections.mysql.database'),
                'CACHE_STORE' => 'array',
                'SESSION_DRIVER' => 'array',
            ],
            str_repeat((string) $index, $chunkSize),
            30,
        );
        $process->start();
        $processes[] = $process;
    }

    foreach ($processes as $process) {
        $process->wait();
        expect($process->isSuccessful())->toBeTrue($process->getErrorOutput());
    }

    expect(MediaUploadSession::query()->findOrFail($uploadId)->received_chunks)
        ->toBe([0, 1, 2]);

    MediaUploadSession::query()->whereKey($uploadId)->delete();
    DB::table('user_permissions')->where('user_id', $userId)->delete();
    DB::table('users')->where('id', $userId)->delete();
    DB::table('site_settings')->delete();
    DB::beginTransaction();
});

it('denies staff without media upload permission and rejects conflicting retries', function (): void {
    $chunkSize = (int) config('media.min_chunk_bytes');
    $uploadId = $this->postJson(route('admin.media.uploads.init'), [
        'type' => 'video',
        'name' => 'conflict.mp4',
        'size' => $chunkSize,
        'mime' => 'video/mp4',
        'chunk_size' => $chunkSize,
        'total_chunks' => 1,
    ])->assertCreated()->json('upload_id');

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
        str_repeat('a', $chunkSize),
    )->assertOk()->assertJsonPath('received', 1);

    $this->call(
        'PUT',
        route('admin.media.uploads.chunk', ['upload' => $uploadId, 'index' => 0]),
        [],
        [],
        [],
        ['CONTENT_TYPE' => 'application/octet-stream', 'HTTP_ACCEPT' => 'application/json'],
        str_repeat('b', $chunkSize),
    )->assertUnprocessable()->assertJsonValidationErrors('chunk');

    $this->actingAs(User::factory()->create())
        ->postJson(route('admin.media.uploads.init'), [
            'type' => 'video',
            'name' => 'denied.mp4',
            'size' => 1,
            'mime' => 'video/mp4',
            'chunk_size' => $chunkSize,
            'total_chunks' => 1,
        ])
        ->assertForbidden();
});

it('returns JSON for oversized raw chunk requests before reading the session', function (): void {
    $uploadId = (string) Str::uuid();

    $this->withServerVariables(['CONTENT_LENGTH' => PHP_INT_MAX])
        ->call(
            'PUT',
            route('admin.media.uploads.chunk', [
                'upload' => $uploadId,
                'index' => 0,
            ]),
            [],
            [],
            [],
            [
                'CONTENT_TYPE' => 'application/octet-stream',
                'HTTP_ACCEPT' => 'application/json',
            ],
        )
        ->assertStatus(413)
        ->assertJsonStructure(['message', 'errors']);
});

it('rejects upload declarations above the CMS video ceiling', function (): void {
    $limit = DB::table('site_settings')
        ->where('setting_key', 'uploads.max_video_mb')
        ->value('setting_value');
    $limitMb = json_decode((string) $limit, true, 512, JSON_THROW_ON_ERROR);

    $this->postJson(route('admin.media.uploads.init'), [
        'type' => 'video',
        'name' => 'too-large.mp4',
        'size' => ((int) $limitMb + 1) * 1024 * 1024,
        'mime' => 'video/mp4',
        'chunk_size' => (int) config('media.min_chunk_bytes'),
        'total_chunks' => 1,
    ])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('size');
});

it('assembles and stores a five-megabyte video through the chunked pipeline', function (): void {
    Storage::fake('media');
    $bytes = "\x00\x00\x00\x18ftypmp42\x00\x00\x00\x00mp42isom";
    $bytes = str_pad($bytes, 5 * 1024 * 1024, "\0");
    $chunkSize = (int) config('media.chunk_bytes');
    $totalChunks = (int) ceil(strlen($bytes) / $chunkSize);
    $uploadId = $this->postJson(route('admin.media.uploads.init'), [
        'type' => 'video',
        'name' => 'five-megabyte.mp4',
        'size' => strlen($bytes),
        'mime' => 'video/mp4',
        'chunk_size' => $chunkSize,
        'total_chunks' => $totalChunks,
    ])->assertCreated()->json('upload_id');

    for ($index = 0; $index < $totalChunks; $index++) {
        $chunk = substr($bytes, $index * $chunkSize, $chunkSize);
        $this->call(
            'PUT',
            route('admin.media.uploads.chunk', ['upload' => $uploadId, 'index' => $index]),
            [],
            [],
            [],
            ['CONTENT_TYPE' => 'application/octet-stream', 'HTTP_ACCEPT' => 'application/json'],
            $chunk,
        )->assertOk();
    }

    $response = $this->postJson(route('admin.media.uploads.complete', $uploadId))
        ->assertOk()
        ->assertJsonPath('data.media_type', 'video')
        ->assertJsonPath('data.original_name', 'five-megabyte.mp4');

    $mediaId = $response->json('data.id');
    $media = Media::query()->findOrFail($mediaId);

    expect($media->file_size)->toBe(strlen($bytes))
        ->and(Storage::disk('media')->exists($media->storage_path))->toBeTrue()
        ->and(MediaUploadSession::query()->findOrFail($uploadId)->status)
        ->toBe(MediaUploadSession::STATUS_COMPLETED);
});

it('keeps an incomplete upload session pending so missing parts can be retried', function (): void {
    $chunkSize = (int) config('media.min_chunk_bytes');
    $uploadId = $this->postJson(route('admin.media.uploads.init'), [
        'type' => 'video',
        'name' => 'incomplete.mp4',
        'size' => $chunkSize + 1,
        'mime' => 'video/mp4',
        'chunk_size' => $chunkSize,
        'total_chunks' => 2,
    ])->assertCreated()->json('upload_id');

    $this->postJson(route('admin.media.uploads.complete', $uploadId))
        ->assertUnprocessable()
        ->assertJsonValidationErrors('upload');

    expect(MediaUploadSession::query()->findOrFail($uploadId)->status)
        ->toBe(MediaUploadSession::STATUS_PENDING);
});

it('returns the saved media record when completion is retried', function (): void {
    Storage::fake('media');
    $bytes = "\x00\x00\x00\x18ftypmp42\x00\x00\x00\x00mp42isom".str_repeat("\0", 128);
    $chunkSize = (int) config('media.min_chunk_bytes');
    $uploadId = $this->postJson(route('admin.media.uploads.init'), [
        'type' => 'video',
        'name' => 'idempotent.mp4',
        'size' => strlen($bytes),
        'mime' => 'video/mp4',
        'chunk_size' => $chunkSize,
        'total_chunks' => 1,
    ])->assertCreated()->json('upload_id');

    $this->call(
        'PUT',
        route('admin.media.uploads.chunk', ['upload' => $uploadId, 'index' => 0]),
        [],
        [],
        [],
        ['CONTENT_TYPE' => 'application/octet-stream', 'HTTP_ACCEPT' => 'application/json'],
        $bytes,
    )->assertOk();

    $first = $this->postJson(route('admin.media.uploads.complete', $uploadId))
        ->assertOk()
        ->json('data.id');
    $second = $this->postJson(route('admin.media.uploads.complete', $uploadId))
        ->assertOk()
        ->json('data.id');

    expect($second)->toBe($first)
        ->and(Media::query()->count())->toBe(1);
});

it('prunes expired upload sessions and their private chunk directories', function (): void {
    $storage = app(MediaUploadStorage::class);
    $uploadId = (string) Str::uuid();
    $directory = $storage->ensureSessionDirectory($uploadId);
    file_put_contents($directory.DIRECTORY_SEPARATOR.'0.part', 'stale');

    $session = MediaUploadSession::query()->create([
        'id' => $uploadId,
        'user_id' => Auth::id(),
        'type' => 'video',
        'original_name' => 'expired.mp4',
        'declared_size' => 5,
        'chunk_size' => (int) config('media.min_chunk_bytes'),
        'total_chunks' => 1,
        'received_chunks' => [0],
        'status' => MediaUploadSession::STATUS_PENDING,
        'expires_at' => now()->subMinute(),
    ]);

    $result = app(PruneMediaUploadSessions::class)->handle();

    expect($result['sessions'])->toBe(1)
        ->and($session->fresh())->toBeNull()
        ->and(is_dir($directory))->toBeFalse();
});

it('cleans abandoned assembling sessions but preserves active assembly work', function (): void {
    $staleId = (string) Str::uuid();
    $activeId = (string) Str::uuid();
    $storage = app(MediaUploadStorage::class);
    $staleDirectory = $storage->ensureSessionDirectory($staleId);
    $activeDirectory = $storage->ensureSessionDirectory($activeId);
    $attributes = [
        'user_id' => Auth::id(),
        'type' => 'video',
        'original_name' => 'assembling.mp4',
        'declared_size' => 5,
        'chunk_size' => (int) config('media.min_chunk_bytes'),
        'total_chunks' => 1,
        'received_chunks' => [0],
        'status' => MediaUploadSession::STATUS_ASSEMBLING,
        'expires_at' => now()->addDay(),
    ];
    MediaUploadSession::query()->create(['id' => $staleId, ...$attributes]);
    MediaUploadSession::query()->create(['id' => $activeId, ...$attributes]);
    DB::table('media_upload_sessions')
        ->where('id', $staleId)
        ->update([
            'updated_at' => now()->subMinutes(
                (int) config('media.assembly_timeout_minutes') + 1,
            ),
        ]);

    $result = app(PruneMediaUploadSessions::class)->handle();

    expect($result['sessions'])->toBe(1)
        ->and(MediaUploadSession::query()->whereKey($staleId)->exists())->toBeFalse()
        ->and(MediaUploadSession::query()->whereKey($activeId)->exists())->toBeTrue()
        ->and(is_dir($staleDirectory))->toBeFalse()
        ->and(is_dir($activeDirectory))->toBeTrue();
});

/**
 * Hosts such as Hostinger disable disk_free_space(); the answer is then unknown.
 */
function fakeDiskSpace(?int $freeBytes): void
{
    app()->instance(DiskSpace::class, new class($freeBytes) extends DiskSpace
    {
        public function __construct(private readonly ?int $fakeFreeBytes) {}

        public function freeBytes(string $path): ?int
        {
            return $this->fakeFreeBytes;
        }
    });
}

function initUploadPayload(): array
{
    $chunkSize = (int) config('media.min_chunk_bytes');

    return [
        'type' => 'video',
        'name' => 'disk.mp4',
        'size' => $chunkSize,
        'mime' => 'video/mp4',
        'chunk_size' => $chunkSize,
        'total_chunks' => 1,
    ];
}

it('still starts an upload when the host hides free disk space', function (): void {
    fakeDiskSpace(null);

    $this->postJson(route('admin.media.uploads.init'), initUploadPayload())->assertCreated();
});

it('refuses an upload that cannot fit on the disk', function (): void {
    fakeDiskSpace(1);

    $this->postJson(route('admin.media.uploads.init'), initUploadPayload())
        ->assertUnprocessable()
        ->assertJsonValidationErrors('upload');
});

it('reports unknown free disk space on the settings diagnostics instead of failing', function (): void {
    fakeDiskSpace(null);

    expect(app(UploadServerDiagnostics::class)->inspect()['freeDiskBytes'])->toBeNull();
});

it('reads free disk space as null for a path it cannot inspect', function (): void {
    $disk = new DiskSpace;

    expect($disk->freeBytes(storage_path()))->toBeInt()->toBeGreaterThan(0)
        ->and($disk->freeBytes(storage_path('does-not-exist-'.Str::random(8))))->toBeNull();
});
