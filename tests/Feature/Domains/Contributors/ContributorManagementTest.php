<?php

use App\Domains\Contributors\Enums\ContributorType;
use App\Domains\Contributors\Models\Contributor;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Models\Role;
use App\Domains\Identity\Models\User;
use App\Domains\Media\Enums\MediaType;
use App\Domains\Media\Models\Media;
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
        Role::query()->where('name', 'editor_in_chief')->firstOrFail(),
        ['assigned_at' => now()],
    );
    $this->actingAs($user);
});

function contributorPayloadForTest(array $overrides = []): array
{
    return [
        'name' => 'স্টাফ প্রতিবেদক',
        'name_en' => 'Staff Reporter',
        'slug' => 'staff-reporter',
        'designation' => 'প্রতিবেদক',
        'bio' => 'সংবাদকর্মী',
        'contributor_type' => ContributorType::StaffReporter->value,
        'user_id' => null,
        'is_active' => true,
        ...$overrides,
    ];
}

it('generates a slug from the English name and rejects duplicate slugs', function (): void {
    Contributor::factory()->create(['slug' => 'duplicate-byline']);

    $this->post(
        route('admin.contributors.store'),
        contributorPayloadForTest(['slug' => 'duplicate-byline']),
    )->assertSessionHasErrors('slug');

    $this->post(
        route('admin.contributors.store'),
        contributorPayloadForTest([
            'name' => 'ছবি প্রতিবেদক',
            'name_en' => 'Photo Reporter',
            'slug' => '',
        ]),
    )->assertRedirect();

    expect(Contributor::query()->where('slug', 'photo-reporter')->exists())->toBeTrue();
});

it('rejects duplicate user links and preserves an existing profile image when omitted', function (): void {
    $user = User::factory()->create();
    $image = Media::factory()->create([
        'media_type' => MediaType::Image->value,
    ]);
    $contributor = Contributor::factory()->create([
        'user_id' => $user->id,
        'profile_media_id' => $image->id,
    ]);

    $this->post(
        route('admin.contributors.store'),
        contributorPayloadForTest([
            'slug' => 'another-byline',
            'user_id' => $user->id,
        ]),
    )->assertSessionHasErrors('user_id');

    $this->put(
        route('admin.contributors.update', $contributor),
        contributorPayloadForTest([
            'slug' => $contributor->slug,
            'user_id' => $user->id,
        ]),
    )->assertRedirect();

    expect($contributor->fresh()->profile_media_id)->toBe($image->id);
});

it('refuses to delete a contributor on published articles and soft-deletes other profiles', function (): void {
    $publishedContributor = Contributor::factory()->create();
    $publishedArticle = Article::factory()->create([
        'status' => ArticleStatus::Published->value,
        'published_at' => now(),
    ]);
    $publishedArticle->authors()->attach($publishedContributor, ['author_order' => 1]);

    $this->delete(route('admin.contributors.destroy', $publishedContributor))
        ->assertSessionHasErrors('contributor');
    expect($publishedContributor->fresh())->not->toBeNull();

    $draftContributor = Contributor::factory()->create();
    $draftArticle = Article::factory()->create();
    $draftArticle->authors()->attach($draftContributor, ['author_order' => 1]);

    $this->delete(route('admin.contributors.destroy', $draftContributor))
        ->assertRedirect(route('admin.contributors.index'));

    expect(Contributor::withTrashed()->findOrFail($draftContributor->id)->trashed())->toBeTrue();
});

it('puts the active staff member’s own contributor profile first in byline search', function (): void {
    $staff = User::factory()->create();
    $staff->roles()->attach(
        Role::query()->where('name', 'editor_in_chief')->firstOrFail(),
        ['assigned_at' => now()],
    );
    Contributor::factory()->create([
        'name' => 'অন্য অবদানকারী',
        'slug' => 'another-contributor',
    ]);
    $ownContributor = Contributor::factory()->create([
        'user_id' => $staff->id,
        'name' => 'নিজের প্রোফাইল',
        'slug' => 'own-contributor',
    ]);

    $this->actingAs($staff)
        ->getJson(route('admin.contributors.search'))
        ->assertOk()
        ->assertJsonPath('0.id', $ownContributor->id)
        ->assertJsonPath('0.is_self', true);
});
