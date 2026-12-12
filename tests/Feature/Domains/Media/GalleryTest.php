<?php

use App\Domains\Identity\Models\Role;
use App\Domains\Identity\Models\User;
use App\Domains\Identity\Services\PermissionResolver;
use App\Domains\Media\Enums\GalleryStatus;
use App\Domains\Media\Enums\MediaType;
use App\Domains\Media\Models\Gallery;
use App\Domains\Media\Models\GalleryItem;
use App\Domains\Media\Models\Media;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RolePermissionSeeder;
use Database\Seeders\RoleSeeder;
use Database\Seeders\SiteSettingSeeder;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function (): void {
    $this->seed([
        PermissionSeeder::class,
        RoleSeeder::class,
        RolePermissionSeeder::class,
        SiteSettingSeeder::class,
    ]);
});

it('restricts gallery management to staff with galleries.manage', function (): void {
    $reporter = User::factory()->create();
    $reporter->roles()->attach(
        Role::query()->where('name', 'reporter')->firstOrFail(),
        ['assigned_at' => now()],
    );
    app(PermissionResolver::class)->forgetForUser($reporter);

    $this->actingAs($reporter)
        ->get(route('admin.galleries.index'))
        ->assertForbidden();
});

it('publishes a gallery with usable photos and keeps it publicly visible only after publish', function (): void {
    $photographer = User::factory()->create();
    $photographer->roles()->attach(
        Role::query()->where('name', 'photographer')->firstOrFail(),
        ['assigned_at' => now()],
    );
    app(PermissionResolver::class)->forgetForUser($photographer);
    $gallery = Gallery::query()->create([
        'title' => 'বন্যার ছবি',
        'slug' => 'flood-photos',
        'status' => GalleryStatus::Draft,
        'created_by' => $photographer->getKey(),
    ]);
    $photo = Media::factory()->create();
    GalleryItem::query()->create([
        'gallery_id' => $gallery->getKey(),
        'media_id' => $photo->getKey(),
        'display_order' => 1,
    ]);

    $this->actingAs($photographer)
        ->get(route('admin.galleries.index'))
        ->assertOk();

    $this->post(route('admin.galleries.publish', $gallery))
        ->assertRedirect();

    $this->get(route('public.photos'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/galleries')
            ->where('galleries.data.0.id', $gallery->getKey()));

    $this->get(route('public.gallery.show', [
        'id' => $gallery->getKey(),
        'slug' => 'old-slug',
    ]))
        ->assertStatus(301)
        ->assertRedirect(route('public.gallery.show', [
            'id' => $gallery->getKey(),
            'slug' => 'flood-photos',
        ]));

    $this->get(route('public.gallery.show', [
        'id' => $gallery->getKey(),
        'slug' => 'flood-photos',
    ]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/gallery')
            ->where(
                'gallery.items.0.id',
                GalleryItem::query()->where('gallery_id', $gallery->getKey())->value('id'),
            ));
});

it('persists gallery photo reordering and rejects non-image media', function (): void {
    $photographer = User::factory()->create();
    $photographer->roles()->attach(
        Role::query()->where('name', 'photographer')->firstOrFail(),
        ['assigned_at' => now()],
    );
    app(PermissionResolver::class)->forgetForUser($photographer);
    $gallery = Gallery::query()->create([
        'title' => 'গ্যালারি',
        'slug' => 'gallery',
        'created_by' => $photographer->getKey(),
    ]);
    $first = Media::factory()->create();
    $second = Media::factory()->create();
    $video = Media::factory()->create([
        'media_type' => MediaType::Video->value,
    ]);
    $firstItem = GalleryItem::query()->create([
        'gallery_id' => $gallery->getKey(),
        'media_id' => $first->getKey(),
        'display_order' => 1,
    ]);
    $secondItem = GalleryItem::query()->create([
        'gallery_id' => $gallery->getKey(),
        'media_id' => $second->getKey(),
        'display_order' => 2,
    ]);

    $this->actingAs($photographer)
        ->post(route('admin.galleries.items.reorder', $gallery), [
            'order' => [$secondItem->getKey(), $firstItem->getKey()],
        ])
        ->assertRedirect();

    expect(GalleryItem::query()
        ->where('gallery_id', $gallery->getKey())
        ->orderBy('display_order')
        ->pluck('id')
        ->map(static fn (int|string $id): int => (int) $id)
        ->all())->toBe([(int) $secondItem->getKey(), (int) $firstItem->getKey()]);

    $this->post(route('admin.galleries.items.store', $gallery), [
        'media_ids' => [$video->getKey()],
    ])->assertSessionHasErrors('media_ids.0');
});

it('does not expose archived galleries to the public list', function (): void {
    $visible = Gallery::query()->create([
        'title' => 'প্রকাশিত',
        'slug' => 'published',
        'status' => GalleryStatus::Published,
        'published_at' => now(),
    ]);
    Gallery::query()->create([
        'title' => 'আর্কাইভ',
        'slug' => 'archived',
        'status' => GalleryStatus::Archived,
        'published_at' => now(),
    ]);

    $this->get(route('public.photos'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('galleries.data.0.id', $visible->getKey())
            ->has('galleries.data', 1));
});
