<?php

use App\Domains\Audit\Models\AuditLog;
use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Enums\AdminPermission;
use App\Domains\Identity\Models\User;
use App\Domains\Media\Jobs\GenerateImageVariants;
use App\Domains\Media\Models\Media;
use Database\Seeders\SiteSettingSeeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;

beforeEach(function (): void {
    $this->seed(SiteSettingSeeder::class);

    $user = User::factory()->create();
    DB::table('user_permissions')->insert([
        ['user_id' => $user->getKey(), 'permission' => AdminPermission::MediaView->value, 'created_at' => now()],
        ['user_id' => $user->getKey(), 'permission' => AdminPermission::MediaUpload->value, 'created_at' => now()],
        ['user_id' => $user->getKey(), 'permission' => AdminPermission::MediaDelete->value, 'created_at' => now()],
    ]);
    $this->actingAs($user);
    Storage::fake('media');
});

it('rejects a PHP payload uploaded with an image extension', function (): void {
    $file = UploadedFile::fake()->createWithContent(
        'not-an-image.jpg',
        '<?php echo "not an image";',
    );

    $this->post(route('admin.media.store'), [
        'type' => 'image',
        'files' => [$file],
    ])
        ->assertSessionHasErrors('files.0');

    expect(Media::query()->count())->toBe(0);
    expect(Storage::disk('media')->allFiles())->toBe([]);
});

it('deduplicates uploads by original file checksum', function (): void {
    $contents = jpegBytesForMediaTest();

    $this->post(route('admin.media.store'), [
        'type' => 'image',
        'files' => [UploadedFile::fake()->createWithContent('first.jpg', $contents)],
    ])->assertRedirect();

    $this->post(route('admin.media.store'), [
        'type' => 'image',
        'files' => [UploadedFile::fake()->createWithContent('second.jpg', $contents)],
    ])->assertRedirect();

    expect(Media::query()->count())->toBe(1);
    expect(AuditLog::query()->where('action', 'media.uploaded')->count())->toBe(1);
});

it('returns JSON for media picker uploads that request JSON', function (): void {
    $this->postJson(route('admin.media.store'), [
        'type' => 'image',
        'files' => [
            UploadedFile::fake()->createWithContent('picker-upload.jpg', jpegBytesForMediaTest()),
        ],
    ])
        ->assertOk()
        ->assertJsonPath('uploaded', 1)
        ->assertJsonPath('duplicates', 0);
});

it('requires an image or video type when opening the media picker', function (): void {
    $this->getJson(route('admin.media.picker'))
        ->assertUnprocessable()
        ->assertJsonValidationErrors('type');
});

it('returns a clear response when PHP rejects an oversized upload request', function (): void {
    $this->withServerVariables(['CONTENT_LENGTH' => PHP_INT_MAX])
        ->postJson(route('admin.media.store'), [])
        ->assertStatus(413)
        ->assertJsonFragment([
            'message' => 'ফাইলটি সার্ভারের সর্বোচ্চ অনুরোধ সীমার চেয়ে বড়। ছোট ফাইল নির্বাচন করুন।',
        ]);
});

it('flashes upload validation errors for oversized Inertia form requests', function (): void {
    $this->from(route('admin.media.index'))
        ->withServerVariables(['CONTENT_LENGTH' => PHP_INT_MAX])
        ->post(route('admin.media.store'), [])
        ->assertRedirect(route('admin.media.index'))
        ->assertSessionHasErrors('files');
});

it('refuses deletion when a live article media pivot references the file', function (): void {
    $media = Media::factory()->create();
    $article = Article::factory()->create();

    DB::table('article_media')->insert([
        'article_id' => $article->getKey(),
        'media_id' => $media->getKey(),
        'external_video_id' => null,
        'display_order' => 0,
        'created_at' => now(),
    ]);

    $this->delete(route('admin.media.destroy', $media))
        ->assertSessionHasErrors('media');

    expect($media->fresh())->not->toBeNull();
});

it('refuses deletion when a mobile advertisement references the file', function (): void {
    $media = Media::factory()->create();

    DB::table('advertisements')->insert([
        'title' => 'Mobile banner',
        'ad_type' => 'image_banner',
        'mobile_media_id' => $media->getKey(),
        'status' => 'active',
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
        'type' => 'image',
        'files' => [UploadedFile::fake()->createWithContent('large.jpg', jpegBytesForMediaTest(1600, 900))],
    ])->assertRedirect();

    Queue::assertPushed(GenerateImageVariants::class);
});

it('stores image uploads as WebP and hashes the original bytes', function (): void {
    Queue::fake();
    $contents = jpegBytesForMediaTest();

    $this->post(route('admin.media.store'), [
        'type' => 'image',
        'files' => [UploadedFile::fake()->createWithContent('source.jpg', $contents)],
    ])->assertRedirect();

    $media = Media::query()->firstOrFail();
    $storedContents = Storage::disk('media')->get($media->storage_path);

    expect($media->file_extension)->toBe('webp')
        ->and($media->mime_type)->toBe('image/webp')
        ->and($media->checksum)->toBe(hash('sha256', $contents))
        ->and((new finfo(FILEINFO_MIME_TYPE))->buffer($storedContents))->toBe('image/webp')
        ->and($media->width)->toBe(1200)
        ->and($media->height)->toBe(800);

    Queue::assertPushed(GenerateImageVariants::class);
});

it('rejects PDFs, mismatched media types, and empty image files as validation errors', function (): void {
    $this->post(route('admin.media.store'), [
        'type' => 'image',
        'files' => [
            UploadedFile::fake()->createWithContent('report.pdf', "%PDF-1.4\n%%EOF"),
        ],
    ])->assertSessionHasErrors('files.0');

    $this->post(route('admin.media.store'), [
        'type' => 'video',
        'files' => [
            UploadedFile::fake()->createWithContent('photo.jpg', jpegBytesForMediaTest()),
        ],
    ])->assertSessionHasErrors('files.0');

    $this->post(route('admin.media.store'), [
        'type' => 'image',
        'files' => [
            UploadedFile::fake()->createWithContent('photo.png', jpegBytesForMediaTest()),
        ],
    ])->assertSessionHasErrors('files.0');

    $this->post(route('admin.media.store'), [
        'type' => 'image',
        'files' => [UploadedFile::fake()->createWithContent('empty.jpg', '')],
    ])->assertSessionHasErrors('files.0');

    expect(Media::query()->count())->toBe(0);
    expect(Storage::disk('media')->allFiles())->toBe([]);
});

it('stores MP4 uploads only as video media', function (): void {
    $mp4 = "\x00\x00\x00\x18ftypmp42\x00\x00\x00\x00mp42isom";

    $this->post(route('admin.media.store'), [
        'type' => 'video',
        'files' => [UploadedFile::fake()->createWithContent('clip.mp4', $mp4)],
    ])->assertRedirect();

    $media = Media::query()->firstOrFail();

    expect($media->media_type->value)->toBe('video')
        ->and($media->mime_type)->toBe('video/mp4')
        ->and($media->file_extension)->toBe('mp4')
        ->and(Storage::disk('media')->get($media->storage_path))->toBe($mp4);
});

it('rejects corrupt and over-limit images before storing them', function (): void {
    $this->post(route('admin.media.store'), [
        'type' => 'image',
        'files' => [
            UploadedFile::fake()->createWithContent('corrupt.jpg', "\xFF\xD8\xFF\xD9"),
        ],
    ])->assertSessionHasErrors('files.0');

    $this->post(route('admin.media.store'), [
        'type' => 'image',
        'files' => [
            UploadedFile::fake()->createWithContent(
                'too-large.jpg',
                jpegBytesForMediaTestDimensions(4000, 4000),
            ),
        ],
    ])->assertSessionHasErrors('files.0');

    expect(Media::query()->count())->toBe(0);
    expect(Storage::disk('media')->allFiles())->toBe([]);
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

it('allows active staff to update media metadata and audits the change', function (): void {
    $reporter = User::factory()->create();
    DB::table('user_permissions')->insert([
        ['user_id' => $reporter->getKey(), 'permission' => AdminPermission::MediaView->value, 'created_at' => now()],
        ['user_id' => $reporter->getKey(), 'permission' => AdminPermission::MediaUpload->value, 'created_at' => now()],
        ['user_id' => $reporter->getKey(), 'permission' => AdminPermission::MediaEdit->value, 'created_at' => now()],
    ]);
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

it('shows only media actions allowed by the current admin permissions', function (): void {
    $deleteOnly = User::factory()->create();
    DB::table('user_permissions')->insert([
        ['user_id' => $deleteOnly->getKey(), 'permission' => AdminPermission::MediaView->value, 'created_at' => now()],
        ['user_id' => $deleteOnly->getKey(), 'permission' => AdminPermission::MediaUpload->value, 'created_at' => now()],
        ['user_id' => $deleteOnly->getKey(), 'permission' => AdminPermission::MediaDelete->value, 'created_at' => now()],
    ]);
    Media::factory()->create();

    $this->actingAs($deleteOnly)
        ->get(route('admin.media.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('canUpload', true)
            ->where('canDelete', true)
            ->where('media.data.0.can_edit', false));
});

it('returns paginated media-picker results to authenticated staff', function (): void {
    $media = Media::factory()->create();

    $this->getJson(route('admin.media.picker', [
        'q' => $media->original_name,
        'type' => 'image',
    ]))
        ->assertOk()
        ->assertJsonPath('data.0.id', $media->getKey())
        ->assertJsonPath('can_upload', true);
});

it('allows article creators to pick media without exposing the upload action', function (): void {
    $articleCreator = grantAdminPermissions(
        User::factory()->create(),
        AdminPermission::ArticlesCreate,
    );

    $this->actingAs($articleCreator)
        ->getJson(route('admin.media.picker', ['type' => 'image']))
        ->assertOk()
        ->assertJsonPath('can_upload', false);
});

it('returns media picker variants using the media variant URL helper', function (): void {
    $media = Media::factory()->create([
        'variants' => [
            '320' => '2026/12/picker-320.webp',
            '1024_jpeg' => '2026/12/picker-1024.jpg',
        ],
    ]);

    $this->getJson(route('admin.media.picker', [
        'type' => 'image',
    ]))
        ->assertOk()
        ->assertJsonPath('data.0.variants', $media->variantUrls());
});

it('dry-runs the legacy conversion command without changing files or records', function (): void {
    $media = Media::factory()->create();
    Storage::disk('media')->put($media->storage_path, jpegBytesForMediaTest());
    $originalPath = $media->storage_path;
    $originalFiles = Storage::disk('media')->allFiles();

    expect(Artisan::call('media:convert-legacy-webp'))->toBe(0)
        ->and($media->fresh()->storage_path)->toBe($originalPath)
        ->and(Storage::disk('media')->allFiles())->toBe($originalFiles);
});

it('converts legacy images and rewrites stored article image URLs when explicitly applied', function (): void {
    Queue::fake();
    $media = Media::factory()->create([
        'file_name' => 'legacy.jpg',
        'storage_path' => '2026/12/legacy.jpg',
        'mime_type' => 'image/jpeg',
        'file_extension' => 'jpg',
        'variants' => ['320' => '2026/12/legacy-320.webp'],
    ]);
    Storage::disk('media')->put($media->storage_path, jpegBytesForMediaTest());
    $oldUrl = $media->url;
    $article = Article::factory()->create([
        'body' => [
            'type' => 'doc',
            'content' => [[
                'type' => 'image',
                'attrs' => [
                    'mediaId' => (int) $media->getKey(),
                    'src' => $oldUrl,
                ],
            ]],
        ],
    ]);

    expect(Artisan::call('media:convert-legacy-webp', ['--apply' => true]))->toBe(0);

    $converted = $media->fresh();
    $newUrl = $converted->url;

    expect($converted->file_extension)->toBe('webp')
        ->and($converted->mime_type)->toBe('image/webp')
        ->and($converted->variants)->toBeNull()
        ->and($converted->storage_path)->not->toBe($media->getRawOriginal('storage_path'))
        ->and(Storage::disk('media')->exists('2026/12/legacy.jpg'))->toBeTrue()
        ->and(Storage::disk('media')->exists($converted->storage_path))->toBeTrue()
        ->and($article->fresh()->body['content'][0]['attrs']['src'])->toBe($newUrl);

    Queue::assertPushed(GenerateImageVariants::class);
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

function jpegBytesForMediaTestDimensions(int $width, int $height): string
{
    $contents = jpegBytesForMediaTest(1, 1);
    $marker = strpos($contents, "\xFF\xC0");

    if ($marker === false) {
        throw new RuntimeException('Could not find the JPEG frame header.');
    }

    return substr_replace(
        $contents,
        pack('n', $height).pack('n', $width),
        $marker + 5,
        4,
    );
}
