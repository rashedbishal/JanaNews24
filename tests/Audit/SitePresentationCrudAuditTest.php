<?php

use App\Domains\Audit\Models\AuditLog;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Models\Article;
use App\Domains\Homepage\Models\HomepageSection;
use App\Domains\Identity\Enums\AdminPermission;
use App\Domains\Identity\Models\User;
use App\Domains\Settings\Models\SiteSetting;
use App\Domains\Taxonomy\Enums\CategoryKind;
use App\Domains\Taxonomy\Models\Category;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Tests\TestCase;

uses(TestCase::class, RefreshDatabase::class);

function auditPresentationStaff(): User
{
    return grantAdminPermissions(
        User::factory()->create(),
        AdminPermission::HomepageView,
        AdminPermission::HomepageSectionsCreate,
        AdminPermission::HomepageSectionsEdit,
        AdminPermission::HomepageSectionsDelete,
        AdminPermission::HomepageSectionsReorder,
        AdminPermission::HomepageItemsAdd,
        AdminPermission::HomepageItemsEdit,
        AdminPermission::HomepageItemsRemove,
        AdminPermission::HomepageItemsReorder,
        AdminPermission::BreakingNewsView,
        AdminPermission::BreakingNewsCreate,
        AdminPermission::BreakingNewsEdit,
        AdminPermission::BreakingNewsDelete,
        AdminPermission::BreakingNewsReorder,
        AdminPermission::CategoriesView,
        AdminPermission::CategoriesDelete,
        AdminPermission::SettingsView,
        AdminPermission::SettingsEdit,
    );
}

it('refuses deletion of a category used by a homepage section', function (): void {
    if (! env('RUN_AUDIT_TESTS')) {
        $this->markTestSkipped('Chunk 57 audit tests are gated.');
    }

    $staff = auditPresentationStaff();
    $category = Category::factory()->create([
        'kind' => CategoryKind::Editorial->value,
        'is_active' => true,
    ]);
    HomepageSection::query()->create([
        'name' => 'Category section',
        'slug' => 'category-section',
        'layout_type' => 'category-block',
        'source_type' => 'category',
        'source_category_id' => $category->getKey(),
        'display_order' => 1,
        'max_items' => 6,
        'is_active' => true,
    ]);

    $this->actingAs($staff)
        ->delete(route('admin.categories.destroy', $category))
        ->assertSessionHasErrors('category');

    expect(Category::query()->find($category->getKey()))->not->toBeNull();
})->skip(fn (): bool => env('RUN_AUDIT_TESTS') !== '1');

it('invalidates the live home:v2 cache when a category is deleted', function (): void {
    if (! env('RUN_AUDIT_TESTS')) {
        $this->markTestSkipped('Chunk 57 audit tests are gated.');
    }

    $staff = auditPresentationStaff();
    $category = Category::factory()->create([
        'kind' => CategoryKind::Editorial->value,
        'is_active' => true,
    ]);
    Cache::put('home:v2', ['stale'], 60);

    $this->actingAs($staff)
        ->delete(route('admin.categories.destroy', $category))
        ->assertRedirect(route('admin.categories.index'));

    expect(Cache::has('home:v2'))->toBeFalse();
})->skip(fn (): bool => env('RUN_AUDIT_TESTS') !== '1');

it('uses the real home:v2 cache key for homepage section invalidation', function (): void {
    if (! env('RUN_AUDIT_TESTS')) {
        $this->markTestSkipped('Chunk 57 audit tests are gated.');
    }

    $staff = auditPresentationStaff();
    Cache::put('home:v2', ['stale'], 60);

    $this->actingAs($staff)
        ->post(route('admin.homepage-sections.store'), [
            'name' => 'Latest audit section',
            'slug' => 'latest-audit-section',
            'layout_type' => 'list',
            'source_type' => 'latest',
            'source_category_id' => null,
            'max_items' => 6,
            'is_active' => true,
        ])
        ->assertRedirect(route('admin.homepage.index'));

    expect(Cache::has('home:v2'))->toBeFalse();
})->skip(fn (): bool => env('RUN_AUDIT_TESTS') !== '1');

it('reports a 120-character breaking-news headline limit in validation messages', function (): void {
    if (! env('RUN_AUDIT_TESTS')) {
        $this->markTestSkipped('Chunk 57 audit tests are gated.');
    }

    $staff = auditPresentationStaff();
    $article = Article::factory()->create([
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);

    $this->actingAs($staff)
        ->from(route('admin.breaking-news.index'))
        ->post(route('admin.breaking-news.store'), [
            'article_id' => $article->getKey(),
            'headline_override' => str_repeat('x', 121),
            'starts_at' => null,
            'ends_at' => null,
            'is_active' => true,
        ])
        ->assertSessionHasErrors('headline_override');

    $errors = session('errors');
    expect($errors->first('headline_override'))->toContain('১২০');
})->skip(fn (): bool => env('RUN_AUDIT_TESTS') !== '1');

it('exposes display.numerals to public site settings', function (): void {
    if (! env('RUN_AUDIT_TESTS')) {
        $this->markTestSkipped('Chunk 57 audit tests are gated.');
    }

    SiteSetting::query()->create([
        'setting_key' => 'display.numerals',
        'setting_value' => 'en',
    ]);

    $this->get(route('public.home'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('publicSite.numerals', 'en'));
})->skip(fn (): bool => env('RUN_AUDIT_TESTS') !== '1');

it('keeps settings audit rows for all changed keys', function (): void {
    if (! env('RUN_AUDIT_TESTS')) {
        $this->markTestSkipped('Chunk 57 audit tests are gated.');
    }

    $staff = auditPresentationStaff();
    SiteSetting::query()->create([
        'setting_key' => 'site.name',
        'setting_value' => 'JanaNews24',
    ]);

    $this->actingAs($staff)
        ->put(route('admin.settings.update'), [
            'group' => 'site',
            'settings' => [
                'site' => [
                    'name' => 'Audit News',
                    'tagline' => '',
                    'logo_media_id' => null,
                ],
            ],
        ])
        ->assertRedirect(route('admin.settings.index'));

    $audit = AuditLog::query()->where('action', 'settings.updated')->sole();
    expect($audit->old_values['site.name'])->toBe('JanaNews24')
        ->and($audit->new_values['site.name'])->toBe('Audit News');
})->skip(fn (): bool => env('RUN_AUDIT_TESTS') !== '1');
