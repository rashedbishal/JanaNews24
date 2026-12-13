<?php

use App\Domains\Audit\Models\AuditLog;
use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Models\Role;
use App\Domains\Identity\Models\User;
use App\Domains\Media\Jobs\GenerateImageVariants;
use App\Domains\Media\Models\Media;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RolePermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\SiteSettingSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;

beforeEach(function (): void {
    $this->seed([
        PermissionSeeder::class,
        RoleSeeder::class,
        RolePermissionSeeder::class,
        SiteSettingSeeder::class,
    ]);

    $user = User::factory()->create();
    $user->roles()->attach(
        Role::query()->where('name', 'editor_in_chief')->firstOrFail(),
        ['assigned_at' => now()],
    );
    $this->actingAs($user);
    Storage::fake('media');
});

it('rejects a PHP payload uploaded with an image extension', function (): void {
    $file = UploadedFile::fake()->createWithContent(
        'not-an-image.jpg',
        '<?php echo "not an image";',
    );

    $this->post(route('admin.media.store'), ['files' => [$file]])
        ->assertSessionHasErrors('files.0');

    expect(Media::query()->count())->toBe(0);
    expect(Storage::disk('media')->allFiles())->toBe([]);
});

it('deduplicates uploads by sanitized file checksum', function (): void {
    $contents = jpegBytesForMediaTest();

    $this->post(route('admin.media.store'), [
        'files' => [UploadedFile::fake()->createWithContent('first.jpg', $contents)],
    ])->assertRedirect();

    $this->post(route('admin.media.store'), [
        'files' => [UploadedFile::fake()->createWithContent('second.jpg', $contents)],
    ])->assertRedirect();

    expect(Media::query()->count())->toBe(1);
    expect(AuditLog::query()->where('action', 'media.uploaded')->count())->toBe(1);
});

it('returns JSON for media picker uploads that request JSON', function (): void {
    $this->postJson(route('admin.media.store'), [
        'files' => [
            UploadedFile::fake()->createWithContent('picker-upload.jpg', jpegBytesForMediaTest()),
        ],
    ])
        ->assertOk()
        ->assertJsonPath('uploaded', 1)
        ->assertJsonPath('duplicates', 0);
});

it('refuses deletion when a revision media snapshot references the file', function (): void {
    $user = User::query()->firstOrFail();
    $media = Media::factory()->create();
    $article = Article::factory()->create();

    DB::table('article_revisions')->insert([
        'article_id' => $article->getKey(),
        'version_number' => 2,
        'edited_by' => $user->getKey(),
        'title' => 'Revision media reference',
        'media_snapshot' => json_encode([
            [
                'media_id' => $media->getKey(),
                'external_video_id' => null,
                'order' => 0,
                'caption_override' => null,
            ],
        ], JSON_THROW_ON_ERROR),
        'created_at' => now(),
        'updated_at' => now(),
    ]);

    $this->delete(route('admin.media.destroy', $media))
        ->assertSessionHasErrors('media');

    expect($media->fresh())->not->toBeNull();
});

it('soft-deletes unreferenced media and keeps its stored file', function (): void {
    $media = Media::factory()->create();
    $path = $media->storage_path;
    Storage::disk('media')->put($path, 'media bytes');

    $this->delete(route('admin.media.destroy', $media))
        ->assertRedirect(route('admin.media.index'));

    expect(Media::withTrashed()->findOrFail($media->getKey())->trashed())->toBeTrue()
        ->and(Storage::disk('media')->exists($path))->toBeTrue();
});

it('dispatches image variant generation for a new image upload', function (): void {
    Queue::fake();

    $this->post(route('admin.media.store'), [
        'files' => [UploadedFile::fake()->createWithContent('large.jpg', jpegBytesForMediaTest(1600, 900))],
    ])->assertRedirect();

    Queue::assertPushed(GenerateImageVariants::class);
});

it('stores WebP sizes and the 1024 pixel JPEG fallback when processing an image', function (): void {
    $media = Media::factory()->create([
        'storage_path' => '2026/12/variant-source.jpg',
        'disk' => 'media',
    ]);
    Storage::disk('media')->put(
        $media->storage_path,
        jpegBytesForMediaTest(1600, 900),
    );

    (new GenerateImageVariants((int) $media->getKey()))->handle();

    $variants = $media->fresh()->variants;

    expect($variants)->toHaveKeys(['320', '640', '1024', '1024_jpeg']);

    foreach ($variants as $path) {
        expect(Storage::disk('media')->exists($path))->toBeTrue();
    }
});

it('allows owners with media.manage_own to update metadata and audits the change', function (): void {
    $reporter = User::factory()->create();
    $reporter->roles()->attach(
        Role::query()->where('name', 'reporter')->firstOrFail(),
        ['assigned_at' => now()],
    );
    $media = Media::factory()->create(['uploaded_by' => $reporter->getKey()]);

    $this->actingAs($reporter)
        ->put(route('admin.media.update', $media), [
            'alt_text' => 'শিরোনাম ছবি',
            'caption' => 'নতুন ক্যাপশন',
            'credit' => 'নিজস্ব প্রতিবেদক',
        ])
        ->assertRedirect(route('admin.media.index'));

    expect($media->fresh()->alt_text)->toBe('শিরোনাম ছবি')
        ->and(AuditLog::query()->where('action', 'media.metadata_updated')->exists())->toBeTrue();
});

it('returns paginated media-picker results to authenticated staff', function (): void {
    $media = Media::factory()->create();

    $this->getJson(route('admin.media.picker', ['q' => $media->original_name]))
        ->assertOk()
        ->assertJsonPath('data.0.id', $media->getKey())
        ->assertJsonPath('can_upload', true);
});

function jpegBytesForMediaTest(int $width = 1200, int $height = 800): string
{
    $image = imagecreatetruecolor($width, $height);
    ob_start();
    imagejpeg($image, null, 90);
    $contents = ob_get_clean();
    imagedestroy($image);

    if (! is_string($contents)) {
        throw new RuntimeException('Could not generate test JPEG bytes.');
    }

    return $contents;
}
