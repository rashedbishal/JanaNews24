<?php

use App\Domains\Audit\Models\AuditLog;
use App\Domains\BreakingNews\Models\BreakingNews;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Models\Article;
use App\Domains\Homepage\Models\HomepageItem;
use App\Domains\Homepage\Models\HomepageSection;
use App\Domains\Identity\Models\Permission;
use App\Domains\Identity\Models\Role;
use App\Domains\Identity\Models\User;
use App\Domains\Identity\Services\PermissionResolver;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\RolePermissionSeeder;
use Database\Seeders\RoleSeeder;
use Illuminate\Support\Facades\Cache;

beforeEach(function (): void {
    $this->seed([
        PermissionSeeder::class,
        RoleSeeder::class,
        RolePermissionSeeder::class,
    ]);
});

it('restricts each CMS area by permission and permits breaking managers to search published articles', function (): void {
    $role = Role::query()->create([
        'name' => 'breaking_news_test_manager',
        'display_name' => 'Breaking News Test Manager',
    ]);
    $role->permissions()->attach(
        Permission::query()->where('name', 'breaking_news.manage')->firstOrFail(),
    );
    $user = User::factory()->create();
    $user->roles()->attach($role, ['assigned_at' => now()]);
    app(PermissionResolver::class)->forgetForUser($user);

    $published = Article::factory()->create([
        'title' => 'Published search result',
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);
    Article::factory()->create([
        'title' => 'Draft search result',
        'status' => ArticleStatus::Draft,
    ]);

    $this->actingAs($user)
        ->get(route('admin.breaking-news.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('admin/breaking-news/index')
            ->has('items', 0));

    $this->get(route('admin.homepage.index'))->assertForbidden();

    $this->getJson(route('admin.articles.search-published', ['q' => 'search']))
        ->assertOk()
        ->assertJsonPath('articles.0.id', $published->getKey())
        ->assertJsonCount(1, 'articles');

    $unauthorized = User::factory()->create();
    app(PermissionResolver::class)->forgetForUser($unauthorized);
    $this->actingAs($unauthorized)
        ->get(route('admin.breaking-news.index'))
        ->assertForbidden();
});

it('adds and reorders breaking entries with published-only validation, auditing, and cache invalidation', function (): void {
    $role = Role::query()->create([
        'name' => 'breaking_news_crud_test',
        'display_name' => 'Breaking News CRUD Test',
    ]);
    $role->permissions()->attach(
        Permission::query()->where('name', 'breaking_news.manage')->firstOrFail(),
    );
    $user = User::factory()->create();
    $user->roles()->attach($role, ['assigned_at' => now()]);
    $this->actingAs($user);

    $first = Article::factory()->create([
        'title' => 'First published story',
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);
    $second = Article::factory()->create([
        'title' => 'Second published story',
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);
    $draft = Article::factory()->create(['status' => ArticleStatus::Draft]);

    Cache::put('breaking:live:v1', ['stale']);
    $this->post(route('admin.breaking-news.store'), [
        'article_id' => $first->getKey(),
        'headline_override' => 'Urgent update',
        'starts_at' => now()->addHour()->toIso8601String(),
        'ends_at' => now()->addHours(2)->toIso8601String(),
        'is_active' => true,
    ])->assertRedirect(route('admin.breaking-news.index'));

    $firstEntry = BreakingNews::query()->where('article_id', $first->getKey())->firstOrFail();
    expect($firstEntry->headline_override)->toBe('Urgent update')
        ->and(Cache::has('breaking:live:v1'))->toBeFalse()
        ->and(AuditLog::query()->where('action', 'breaking_news.created')->count())->toBe(1);

    $this->from(route('admin.breaking-news.index'))
        ->post(route('admin.breaking-news.store'), [
            'article_id' => $draft->getKey(),
            'is_active' => true,
        ])
        ->assertSessionHasErrors('article_id');

    $this->post(route('admin.breaking-news.store'), [
        'article_id' => $second->getKey(),
        'is_active' => true,
    ])->assertRedirect(route('admin.breaking-news.index'));
    $secondEntry = BreakingNews::query()->where('article_id', $second->getKey())->firstOrFail();

    Cache::put('breaking:live:v1', ['stale']);
    $this->post(route('admin.breaking-news.reorder'), [
        'order' => [$secondEntry->getKey(), $firstEntry->getKey()],
    ])->assertRedirect(route('admin.breaking-news.index'));

    expect($secondEntry->fresh()->display_order)->toBe(1)
        ->and($firstEntry->fresh()->display_order)->toBe(2)
        ->and(Cache::has('breaking:live:v1'))->toBeFalse()
        ->and(AuditLog::query()->where('action', 'breaking_news.reordered')->count())->toBe(1);
});

it('allows an unpublished existing breaking entry to be disabled but not reactivated', function (): void {
    $role = Role::query()->create([
        'name' => 'breaking_news_disable_test',
        'display_name' => 'Breaking News Disable Test',
    ]);
    $role->permissions()->attach(
        Permission::query()->where('name', 'breaking_news.manage')->firstOrFail(),
    );
    $user = User::factory()->create();
    $user->roles()->attach($role, ['assigned_at' => now()]);
    $this->actingAs($user);

    $article = Article::factory()->create([
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);
    $entry = BreakingNews::query()->create([
        'article_id' => $article->getKey(),
        'display_order' => 1,
        'is_active' => true,
    ]);
    $article->update(['status' => ArticleStatus::Archived]);

    $payload = [
        'article_id' => $article->getKey(),
        'headline_override' => '',
        'starts_at' => null,
        'ends_at' => null,
        'is_active' => false,
    ];

    $this->put(route('admin.breaking-news.update', $entry), $payload)
        ->assertRedirect(route('admin.breaking-news.index'));
    expect($entry->fresh()->is_active)->toBeFalse();

    $this->put(route('admin.breaking-news.update', $entry), [
        ...$payload,
        'is_active' => true,
    ])->assertSessionHasErrors('article_id');
});

it('manages homepage sections and placements with published-only selection, ordering, and invalidation', function (): void {
    $role = Role::query()->create([
        'name' => 'homepage_cms_test_manager',
        'display_name' => 'Homepage CMS Test Manager',
    ]);
    $role->permissions()->attach(
        Permission::query()->where('name', 'homepage.manage')->firstOrFail(),
    );
    $user = User::factory()->create();
    $user->roles()->attach($role, ['assigned_at' => now()]);
    $this->actingAs($user);

    $this->post(route('admin.homepage-sections.store'), [
        'name' => 'Lead Stories',
        'slug' => 'lead-stories-test',
        'layout_type' => 'lead',
        'source_type' => 'manual',
        'max_items' => 5,
        'is_active' => true,
    ])->assertRedirect(route('admin.homepage.index'));
    $firstSection = HomepageSection::query()->where('slug', 'lead-stories-test')->firstOrFail();

    $this->post(route('admin.homepage-sections.store'), [
        'name' => 'Latest Stories',
        'slug' => 'latest-stories-test',
        'layout_type' => 'list',
        'source_type' => 'latest',
        'max_items' => 10,
        'is_active' => true,
    ])->assertRedirect(route('admin.homepage.index'));
    $secondSection = HomepageSection::query()->where('slug', 'latest-stories-test')->firstOrFail();

    Cache::put('home:v1', ['stale']);
    $this->post(route('admin.homepage-sections.reorder'), [
        'order' => [$secondSection->getKey(), $firstSection->getKey()],
    ])->assertRedirect(route('admin.homepage.index'));

    expect($secondSection->fresh()->display_order)->toBe(1)
        ->and($firstSection->fresh()->display_order)->toBe(2)
        ->and(Cache::has('home:v1'))->toBeFalse();

    $published = Article::factory()->create([
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);
    $draft = Article::factory()->create(['status' => ArticleStatus::Draft]);

    Cache::put('home:v1', ['stale']);
    $this->post(route('admin.homepage-sections.items.store', $firstSection), [
        'article_id' => $published->getKey(),
    ])->assertRedirect(route('admin.homepage.index'));

    expect(HomepageItem::query()->where('article_id', $published->getKey())->exists())->toBeTrue()
        ->and(Cache::has('home:v1'))->toBeFalse()
        ->and(AuditLog::query()->where('action', 'homepage_item.added')->count())->toBe(1);

    $this->get(route('admin.homepage.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('admin/homepage/index')
            ->has('sections', 2));

    $this->from(route('admin.homepage.index'))
        ->post(route('admin.homepage-sections.items.store', $firstSection), [
            'article_id' => $draft->getKey(),
        ])
        ->assertSessionHasErrors('article_id');
});
