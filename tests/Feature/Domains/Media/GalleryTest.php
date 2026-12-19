<?php

use App\Domains\Identity\Enums\AdminPermission;
use App\Domains\Identity\Models\User;
use App\Domains\Media\Enums\GalleryStatus;
use App\Domains\Media\Enums\MediaType;
use App\Domains\Media\Models\Gallery;
use App\Domains\Media\Models\GalleryItem;
use App\Domains\Media\Models\Media;
use Database\Seeders\SiteSettingSeeder;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function (): void {
    $this->seed([
        SiteSettingSeeder::class,
    ]);
});

function galleryStaff(): User
{
    $user = User::factory()->create();
    $permissions = [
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
    ];
    DB::table('user_permissions')->insert(array_map(
        static fn (AdminPermission $permission): array => [
            'user_id' => $user->getKey(),
            'permission' => $permission->value,
            'created_at' => now(),
        ],
        $permissions,
    ));

    return $user;
}

it('allows every active staff member to manage galleries', function (): void {
    $reporter = galleryStaff();

    $this->actingAs($reporter)
        ->get(route('admin.galleries.index'))
        ->assertOk();
});

it('creates a draft gallery for the active staff member', function (): void {
    $staff = galleryStaff();

    $response = $this->actingAs($staff)
        ->post(route('admin.galleries.store'), [
            'title' => 'শহরের ছবি',
            'slug' => 'city-photos',
            'description' => '',
            'cover_media_id' => null,
        ]);

    $response->assertRedirect();

    $gallery = Gallery::query()->where('slug', 'city-photos')->sole();

    $response->assertRedirect(route('admin.galleries.edit', ['gallery' => $gallery]));

    expect($gallery->status)->toBe(GalleryStatus::Draft)
        ->and($gallery->created_by)->toBe($staff->getKey());
});

it('supports the complete gallery lifecycle for an active staff member', function (): void {
    $staff = galleryStaff();
    $cover = Media::factory()->create();
    $photos = Media::factory()->count(3)->create();

    $this->actingAs($staff)
        ->post(route('admin.galleries.store'), [
            'title' => 'শহরের ছবি',
            'slug' => 'city-gallery',
            'description' => '',
            'cover_media_id' => null,
        ])
        ->assertRedirect();

    $gallery = Gallery::query()->where('slug', 'city-gallery')->sole();

    $this->get(route('public.photos'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->has('galleries.data', 0));
    $this->get(route('public.gallery.show', [
        'id' => $gallery->getKey(),
        'slug' => $gallery->slug,
    ]))->assertNotFound();

    $this->put(route('admin.galleries.update', $gallery), [
        'title' => 'শহরের তিন ছবি',
        'slug' => 'city-gallery-updated',
        'description' => 'শহরের ছবির গল্প',
        'cover_media_id' => $cover->getKey(),
    ])->assertRedirect();

    $this->get(route('admin.galleries.edit', $gallery))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('gallery.title', 'শহরের তিন ছবি')
            ->where('gallery.cover_media_id', $cover->getKey())
            ->has('gallery.items', 0));

    $this->post(route('admin.galleries.items.store', $gallery), [
        'media_ids' => $photos->modelKeys(),
    ])->assertRedirect();

    $items = GalleryItem::query()
        ->where('gallery_id', $gallery->getKey())
        ->orderBy('display_order')
        ->get();

    expect($items)->toHaveCount(3);

    $this->patch(route('admin.galleries.items.update', [
        'gallery' => $gallery,
        'item' => $items[0],
    ]), [
        'caption' => 'প্রথম ছবির ক্যাপশন',
    ])->assertRedirect();

    $orderedItems = $items->reverse()->values();
    $this->post(route('admin.galleries.items.reorder', $gallery), [
        'order' => $orderedItems->modelKeys(),
    ])->assertRedirect();

    expect(GalleryItem::query()
        ->where('gallery_id', $gallery->getKey())
        ->orderBy('display_order')
        ->pluck('id')
        ->map(static fn (int|string $id): int => (int) $id)
        ->all())->toBe($orderedItems->modelKeys());

    $this->delete(route('admin.galleries.items.destroy', [
        'gallery' => $gallery,
        'item' => $items[1],
    ]))->assertRedirect();

    expect(GalleryItem::query()->where('gallery_id', $gallery->getKey())->count())->toBe(2);

    $this->post(route('admin.galleries.publish', $gallery))->assertRedirect();
    $gallery->refresh();
    expect($gallery->status)->toBe(GalleryStatus::Published);

    $this->get(route('public.photos'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('galleries.data.0.id', $gallery->getKey()));

    $this->get(route('public.gallery.show', [
        'id' => $gallery->getKey(),
        'slug' => $gallery->slug,
    ]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('gallery.items.1.caption', 'প্রথম ছবির ক্যাপশন')
            ->has('gallery.items', 2));

    $this->post(route('admin.galleries.archive', $gallery))->assertRedirect();
    $gallery->refresh();
    expect($gallery->status)->toBe(GalleryStatus::Archived);

    $this->get(route('public.photos'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->has('galleries.data', 0));

    $this->get(route('public.gallery.show', [
        'id' => $gallery->getKey(),
        'slug' => $gallery->slug,
    ]))->assertNotFound();

    $this->post(route('admin.galleries.publish', $gallery))->assertRedirect();
    expect($gallery->fresh()->status)->toBe(GalleryStatus::Published);

    $this->delete(route('admin.galleries.destroy', $gallery))
        ->assertRedirect(route('admin.galleries.index'));

    expect(Gallery::withTrashed()->whereKey($gallery->getKey())->exists())->toBeTrue();

    $this->get(route('public.gallery.show', [
        'id' => $gallery->getKey(),
        'slug' => $gallery->slug,
    ]))->assertNotFound();
});

it('validates image-only covers and gallery items without returning a server error', function (): void {
    $staff = galleryStaff();
    $video = Media::factory()->create(['media_type' => MediaType::Video]);

    $this->actingAs($staff)
        ->post(route('admin.galleries.store'), [
            'title' => 'ভিডিও কভার',
            'slug' => 'video-cover',
            'cover_media_id' => $video->getKey(),
        ])
        ->assertSessionHasErrors('cover_media_id');

    $gallery = Gallery::query()->create([
        'title' => 'ছবির গ্যালারি',
        'slug' => 'photo-gallery',
        'created_by' => $staff->getKey(),
    ]);

    $this->post(route('admin.galleries.items.store', $gallery), [
        'media_ids' => [$video->getKey()],
    ])->assertSessionHasErrors('media_ids.0');

    $this->post(route('admin.galleries.publish', $gallery))
        ->assertSessionHasErrors('gallery');
});

it('filters the admin gallery index by title and slug', function (): void {
    $staff = galleryStaff();
    Gallery::query()->create([
        'title' => 'নদীর ছবি',
        'slug' => 'river-photo-set',
        'created_by' => $staff->getKey(),
    ]);
    $matched = Gallery::query()->create([
        'title' => 'শহরের ছবি',
        'slug' => 'city-photo-set',
        'created_by' => $staff->getKey(),
    ]);

    $this->actingAs($staff)
        ->get(route('admin.galleries.index', ['search' => 'city-photo']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('filters.search', 'city-photo')
            ->has('galleries.data', 1)
            ->where('galleries.data.0.id', $matched->getKey()));
});

it('publishes a gallery with usable photos and keeps it publicly visible only after publish', function (): void {
    $photographer = galleryStaff();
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
    $photographer = galleryStaff();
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
