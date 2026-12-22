<?php

use App\Domains\Audit\Models\AuditLog;
use App\Domains\Identity\Enums\AdminPermission;
use App\Domains\Identity\Models\User;
use App\Domains\Media\Actions\DeleteMedia;
use App\Domains\Media\Enums\MediaType;
use App\Domains\Media\Models\Media;
use App\Domains\Settings\Models\SiteSetting;
use App\Domains\Settings\Services\LoginBackgroundResolver;
use Database\Seeders\SiteSettingSeeder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Inertia\Testing\AssertableInertia as Assert;

function loginBackgroundPayload(?int $mediaId, mixed $focalX = 30, mixed $focalY = 70, mixed $zoom = 1): array
{
    return [
        'group' => 'appearance',
        'settings' => [
            'appearance' => [
                'login_background_media_id' => $mediaId,
                'login_background_focal_x' => $focalX,
                'login_background_focal_y' => $focalY,
                'login_background_zoom' => $zoom,
            ],
        ],
    ];
}

it('saves an image and focal point, audits the change, and exposes only the resolved login background', function (): void {
    $this->seed(SiteSettingSeeder::class);
    Storage::fake('media');
    $media = Media::factory()->create([
        'variants' => [
            '640' => 'login/640.webp',
            '1600' => 'login/1600.webp',
        ],
    ]);
    Storage::disk('media')->put($media->storage_path, 'original');
    Storage::disk('media')->put('login/640.webp', 'small');
    Storage::disk('media')->put('login/1600.webp', 'large');
    expect(app(LoginBackgroundResolver::class)->resolve()['isDefault'])->toBeTrue();
    $admin = grantAdminPermissions(
        User::factory()->create(),
        AdminPermission::SettingsView,
        AdminPermission::SettingsEdit,
    );

    $this->actingAs($admin)
        ->put(route('admin.settings.update'), loginBackgroundPayload($media->getKey(), 31.26, 69.94))
        ->assertRedirect(route('admin.settings.index'));

    $auditLog = AuditLog::query()->where('action', 'settings.updated')->firstOrFail();

    expect(SiteSetting::query()
        ->where('setting_key', 'appearance.login_background_media_id')
        ->value('setting_value'))->toBe($media->getKey())
        ->and(SiteSetting::query()
            ->where('setting_key', 'appearance.login_background_focal_x')
            ->value('setting_value'))->toBe(31.3)
        ->and(SiteSetting::query()
            ->where('setting_key', 'appearance.login_background_focal_y')
            ->value('setting_value'))->toBe(69.9)
        ->and($auditLog->old_values['appearance.login_background_media_id'])->toBeNull()
        ->and($auditLog->new_values['appearance.login_background_media_id'])->toBe($media->getKey())
        ->and($auditLog->new_values['appearance.login_background_focal_x'])->toBe(31.3);

    $this->app['auth']->guard('web')->logout();
    $this->get(route('login'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/auth/login')
            ->where('loginBackground', function (array|Collection $background) use ($media): bool {
                $resolved = $background instanceof Collection ? $background->all() : $background;

                expect(array_keys($resolved))->toBe([
                    'url',
                    'srcset',
                    'width',
                    'height',
                    'focalX',
                    'focalY',
                    'zoom',
                    'isDefault',
                ])
                    ->and(
                        str_starts_with($resolved['url'], '/')
                        || str_starts_with($resolved['url'], 'http'),
                    )->toBeTrue()
                    ->and($resolved['srcset'])->toContain('/storage/login/640.webp 640w')
                    ->and($resolved['srcset'])->not->toContain($media->storage_path)
                    ->and($resolved['focalX'])->toBe(31.3)
                    ->and($resolved['focalY'])->toBe(69.9)
                    ->and($resolved['zoom'])->toBe(1)
                    ->and($resolved['isDefault'])->toBeFalse();

                return true;
            }));
});

it('stores an explicit JSON null when removing the image and resolves the bundled default', function (): void {
    $this->seed(SiteSettingSeeder::class);
    $admin = grantAdminPermissions(
        User::factory()->create(),
        AdminPermission::SettingsView,
        AdminPermission::SettingsEdit,
    );
    SiteSetting::query()->where('setting_key', 'appearance.login_background_media_id')->update([
        'setting_value' => json_encode(42),
    ]);

    $this->actingAs($admin)
        ->put(route('admin.settings.update'), loginBackgroundPayload(null, 42.6, 70))
        ->assertRedirect(route('admin.settings.index'));

    expect(DB::table('site_settings')
        ->where('setting_key', 'appearance.login_background_media_id')
        ->value('setting_value'))->toBe('null')
        ->and($this->app->make(LoginBackgroundResolver::class)->resolve())
        ->toMatchArray([
            'focalX' => 42.6,
            'focalY' => 70,
            'isDefault' => true,
        ]);
});

it('rejects invalid media and focal values without saving any appearance setting', function (): void {
    $admin = grantAdminPermissions(
        User::factory()->create(),
        AdminPermission::SettingsView,
        AdminPermission::SettingsEdit,
    );
    $video = Media::factory()->create(['media_type' => MediaType::Video]);
    $deletedImage = Media::factory()->create();
    $deletedImage->delete();
    $image = Media::factory()->create();

    foreach ([
        [$video->getKey(), 30, 70, 1],
        [999999, 30, 70, 1],
        [$deletedImage->getKey(), 30, 70, 1],
        [$image->getKey(), -1, 70, 1],
        [$image->getKey(), 30, 101, 1],
        [$image->getKey(), 'not-a-number', 70, 1],
        [$image->getKey(), 30, 'not-a-number', 1],
        [$image->getKey(), 30, 70, 0.9],
        [$image->getKey(), 30, 70, 3.1],
    ] as [$mediaId, $focalX, $focalY, $zoom]) {
        $this->actingAs($admin)
            ->put(route('admin.settings.update'), loginBackgroundPayload($mediaId, $focalX, $focalY, $zoom))
            ->assertSessionHasErrors();
    }

    expect(SiteSetting::query()
        ->where('setting_key', 'appearance.login_background_media_id')
        ->exists())->toBeFalse()
        ->and(SiteSetting::query()
            ->where('setting_key', 'appearance.login_background_focal_x')
            ->exists())->toBeFalse();
});

it('falls back when the selected media file is missing or its media row is deleted', function (): void {
    Storage::fake('media');
    $media = Media::factory()->create();
    Storage::disk('media')->put($media->storage_path, 'image');
    DB::table('site_settings')->insert([
        'setting_key' => 'appearance.login_background_media_id',
        'setting_value' => json_encode($media->getKey()),
        'updated_by' => null,
        'updated_at' => now(),
    ]);
    $resolver = $this->app->make(LoginBackgroundResolver::class);

    expect($resolver->resolve()['isDefault'])->toBeFalse();

    $media->delete();

    expect($resolver->resolve()['isDefault'])->toBeTrue();

    $missingFile = Media::factory()->create();
    DB::table('site_settings')
        ->where('setting_key', 'appearance.login_background_media_id')
        ->update(['setting_value' => json_encode($missingFile->getKey())]);

    expect($resolver->resolve()['isDefault'])->toBeTrue();

    $this->get(route('login'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('loginBackground.isDefault', true));
});

it('protects the login background media from deletion and allows deletion after it is cleared', function (): void {
    $media = Media::factory()->create();
    DB::table('site_settings')->insert([
        'setting_key' => 'appearance.login_background_media_id',
        'setting_value' => json_encode($media->getKey()),
        'updated_by' => null,
        'updated_at' => now(),
    ]);

    expect(fn () => app(DeleteMedia::class)->handle($media))
        ->toThrow(ValidationException::class);

    SiteSetting::query()->where('setting_key', 'appearance.login_background_media_id')->update([
        'setting_value' => json_encode(null),
    ]);

    app(DeleteMedia::class)->handle($media);

    expect(Media::query()->whereKey($media->getKey())->exists())->toBeFalse();
});

it('requires settings edit permission to save the login page background', function (): void {
    $admin = grantAdminPermissions(
        User::factory()->create(),
        AdminPermission::SettingsView,
    );

    $this->actingAs($admin)
        ->put(route('admin.settings.update'), loginBackgroundPayload(null))
        ->assertForbidden();
});
