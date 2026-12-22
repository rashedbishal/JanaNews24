<?php

use App\Domains\Audit\Models\AuditLog;
use App\Domains\BreakingNews\Http\Requests\Admin\SaveBreakingNewsRequest;
use App\Domains\BreakingNews\Models\BreakingNews;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Models\Article;
use App\Domains\Homepage\Models\HomepageItem;
use App\Domains\Homepage\Models\HomepageSection;
use App\Domains\Homepage\Services\HomepageBuilder;
use App\Domains\Identity\Enums\AdminPermission;
use App\Domains\Identity\Models\User;
use App\Domains\Taxonomy\Models\Category;
use Illuminate\Support\Facades\Cache;

function homepageAdmin(AdminPermission ...$permissions): User
{
    return grantAdminPermissions(User::factory()->create(), ...$permissions);
}

it('restricts each CMS area by permission and permits breaking managers to search published articles', function (): void {
    $user = homepageAdmin(
        AdminPermission::BreakingNewsView,
        AdminPermission::BreakingNewsCreate,
    );

    $published = Article::factory()->create([
        'title' => 'Published search result',
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);
    Article::factory()->create([
        'title' => 'Draft search result',
        'status' => ArticleStatus::Archived,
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

});

it('adds and reorders breaking entries with published-only validation, auditing, and cache invalidation', function (): void {
    $user = homepageAdmin(
        AdminPermission::BreakingNewsView,
        AdminPermission::BreakingNewsCreate,
        AdminPermission::BreakingNewsEdit,
        AdminPermission::BreakingNewsReorder,
    );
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
    $draft = Article::factory()->create(['status' => ArticleStatus::Archived]);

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
    $user = homepageAdmin(
        AdminPermission::BreakingNewsView,
        AdminPermission::BreakingNewsEdit,
    );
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

    $article->delete();
    $this->put(route('admin.breaking-news.update', $entry), $payload)
        ->assertRedirect(route('admin.breaking-news.index'));
    expect($entry->fresh()->is_active)->toBeFalse();
});

it('updates, validates, and deletes breaking entries with audit and cache invalidation', function (): void {
    $user = homepageAdmin(
        AdminPermission::BreakingNewsView,
        AdminPermission::BreakingNewsCreate,
        AdminPermission::BreakingNewsEdit,
        AdminPermission::BreakingNewsDelete,
    );
    $this->actingAs($user);

    $original = Article::factory()->create([
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);
    $replacement = Article::factory()->create([
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);
    $target = Article::factory()->create([
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);
    $otherEntry = BreakingNews::query()->create([
        'article_id' => $original->getKey(),
        'display_order' => 1,
        'is_active' => true,
    ]);
    $entry = BreakingNews::query()->create([
        'article_id' => $replacement->getKey(),
        'display_order' => 2,
        'is_active' => true,
    ]);

    $this->put(route('admin.breaking-news.update', $entry), [
        'article_id' => $original->getKey(),
        'headline_override' => 'Updated headline',
        'starts_at' => now()->addMinute()->toIso8601String(),
        'ends_at' => now()->addMinutes(2)->toIso8601String(),
        'is_active' => true,
    ])->assertSessionHasErrors('article_id');

    $startsAt = now()->addMinute();
    $endsAt = now()->addMinutes(2);
    Cache::put('breaking:live:v1', ['stale']);
    $this->put(route('admin.breaking-news.update', $entry), [
        'article_id' => $target->getKey(),
        'headline_override' => 'Updated headline',
        'starts_at' => $startsAt->toIso8601String(),
        'ends_at' => $endsAt->toIso8601String(),
        'is_active' => true,
    ])->assertRedirect(route('admin.breaking-news.index'));

    expect($entry->fresh()->article_id)->toBe($target->getKey())
        ->and($entry->fresh()->headline_override)->toBe('Updated headline')
        ->and($entry->fresh()->starts_at->toIso8601String())->toBe($startsAt->toIso8601String())
        ->and($entry->fresh()->ends_at->toIso8601String())->toBe($endsAt->toIso8601String())
        ->and($entry->fresh()->is_active)->toBeTrue()
        ->and(AuditLog::query()->where('action', 'breaking_news.updated')->exists())
        ->toBeTrue()
        ->and(Cache::has('breaking:live:v1'))->toBeFalse();

    $this->from(route('admin.breaking-news.index'))
        ->put(route('admin.breaking-news.update', $entry), [
            'article_id' => $target->getKey(),
            'headline_override' => str_repeat('x', SaveBreakingNewsRequest::HEADLINE_MAX + 1),
            'starts_at' => now()->addMinutes(3)->toIso8601String(),
            'ends_at' => now()->addMinutes(4)->toIso8601String(),
            'is_active' => true,
        ])
        ->assertSessionHasErrors('headline_override');

    $this->from(route('admin.breaking-news.index'))
        ->put(route('admin.breaking-news.update', $entry), [
            'article_id' => $target->getKey(),
            'headline_override' => 'Valid headline',
            'starts_at' => now()->addMinutes(3)->toIso8601String(),
            'ends_at' => now()->addMinutes(2)->toIso8601String(),
            'is_active' => true,
        ])
        ->assertSessionHasErrors('ends_at');

    Cache::put('breaking:live:v1', ['stale']);
    $this->delete(route('admin.breaking-news.destroy', $entry))
        ->assertRedirect(route('admin.breaking-news.index'));
    expect(BreakingNews::query()->whereKey($entry->getKey())->exists())
        ->toBeFalse()
        ->and(AuditLog::query()->where('action', 'breaking_news.deleted')->exists())
        ->toBeTrue()
        ->and(Cache::has('breaking:live:v1'))->toBeFalse()
        ->and($otherEntry->fresh())->not->toBeNull();

    $this->actingAs(homepageAdmin(AdminPermission::BreakingNewsView))
        ->delete(route('admin.breaking-news.destroy', $otherEntry))
        ->assertForbidden();
});

it('manages homepage sections and placements with published-only selection, ordering, and invalidation', function (): void {
    $user = homepageAdmin(
        AdminPermission::HomepageView,
        AdminPermission::HomepageSectionsCreate,
        AdminPermission::HomepageSectionsReorder,
        AdminPermission::HomepageItemsAdd,
    );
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
    $this->delete(route('admin.homepage-sections.destroy', $firstSection))
        ->assertForbidden();

    $this->post(route('admin.homepage-sections.store'), [
        'name' => 'Latest Stories',
        'slug' => 'latest-stories-test',
        'layout_type' => 'list',
        'source_type' => 'latest',
        'max_items' => 10,
        'is_active' => true,
    ])->assertRedirect(route('admin.homepage.index'));
    $secondSection = HomepageSection::query()->where('slug', 'latest-stories-test')->firstOrFail();

    Cache::put(HomepageBuilder::CACHE_KEY, ['stale']);
    $this->post(route('admin.homepage-sections.reorder'), [
        'order' => [$secondSection->getKey(), $firstSection->getKey()],
    ])->assertRedirect(route('admin.homepage.index'));

    expect($secondSection->fresh()->display_order)->toBe(1)
        ->and($firstSection->fresh()->display_order)->toBe(2)
        ->and(Cache::has(HomepageBuilder::CACHE_KEY))->toBeFalse();

    $published = Article::factory()->create([
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);
    $draft = Article::factory()->create(['status' => ArticleStatus::Archived]);

    Cache::put(HomepageBuilder::CACHE_KEY, ['stale']);
    $this->post(route('admin.homepage-sections.items.store', $firstSection), [
        'article_id' => $published->getKey(),
    ])->assertRedirect(route('admin.homepage.index'));

    expect(HomepageItem::query()->where('article_id', $published->getKey())->exists())->toBeTrue()
        ->and(Cache::has(HomepageBuilder::CACHE_KEY))->toBeFalse()
        ->and(AuditLog::query()->where('action', 'homepage_item.added')->count())->toBe(1);
    $item = HomepageItem::query()->where('article_id', $published->getKey())->firstOrFail();
    $this->delete(route('admin.homepage-items.destroy', $item))->assertForbidden();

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

it('updates and deletes homepage sections with validation, cascading items, auditing, cache invalidation, and permissions', function (): void {
    $user = homepageAdmin(
        AdminPermission::HomepageSectionsCreate,
        AdminPermission::HomepageSectionsEdit,
        AdminPermission::HomepageSectionsDelete,
    );
    $this->actingAs($user);
    $category = Category::factory()->create();

    $this->post(route('admin.homepage-sections.store'), [
        'name' => 'Original section',
        'slug' => 'original-section',
        'layout_type' => 'list',
        'source_type' => 'latest',
        'max_items' => 8,
        'is_active' => true,
    ])->assertRedirect(route('admin.homepage.index'));
    $section = HomepageSection::query()->where('slug', 'original-section')->firstOrFail();

    $this->put(route('admin.homepage-sections.update', $section), [
        'name' => 'Updated section',
        'slug' => 'updated-section',
        'layout_type' => 'grid',
        'source_type' => 'category',
        'source_category_id' => $category->getKey(),
        'max_items' => 12,
        'is_active' => false,
    ])->assertRedirect(route('admin.homepage.index'));

    $updatedSection = $section->fresh();
    expect($updatedSection->name)->toBe('Updated section')
        ->and($updatedSection->slug)->toBe('updated-section')
        ->and($updatedSection->layout_type)->toBe('grid')
        ->and($updatedSection->source_type->value)->toBe('category')
        ->and($updatedSection->source_category_id)->toBe($category->getKey())
        ->and($updatedSection->max_items)->toBe(12)
        ->and($updatedSection->is_active)->toBeFalse();

    $this->from(route('admin.homepage.index'))
        ->put(route('admin.homepage-sections.update', $section), [
            'name' => 'Missing category',
            'slug' => 'missing-category',
            'layout_type' => 'category-block',
            'source_type' => 'category',
            'source_category_id' => null,
            'max_items' => 10,
            'is_active' => true,
        ])
        ->assertSessionHasErrors('source_category_id');

    $duplicate = HomepageSection::query()->create([
        'name' => 'Duplicate slug',
        'slug' => 'reserved-section',
        'layout_type' => 'list',
        'source_type' => 'latest',
        'display_order' => 2,
        'max_items' => 5,
        'is_active' => true,
    ]);
    $this->from(route('admin.homepage.index'))
        ->put(route('admin.homepage-sections.update', $section), [
            'name' => 'Updated section',
            'slug' => $duplicate->slug,
            'layout_type' => 'grid',
            'source_type' => 'category',
            'source_category_id' => $category->getKey(),
            'max_items' => 12,
            'is_active' => false,
        ])
        ->assertSessionHasErrors('slug');

    $item = HomepageItem::query()->create([
        'section_id' => $section->getKey(),
        'article_id' => Article::factory()->create([
            'status' => ArticleStatus::Published,
            'published_at' => now(),
        ])->getKey(),
        'display_order' => 1,
    ]);
    Cache::put(HomepageBuilder::CACHE_KEY, ['stale']);
    $this->delete(route('admin.homepage-sections.destroy', $section))
        ->assertRedirect(route('admin.homepage.index'));

    expect(HomepageSection::query()->whereKey($section->getKey())->exists())
        ->toBeFalse()
        ->and(HomepageItem::query()->whereKey($item->getKey())->exists())
        ->toBeFalse()
        ->and(Cache::has(HomepageBuilder::CACHE_KEY))
        ->toBeFalse()
        ->and(AuditLog::query()->where('action', 'homepage_section.updated')->exists())
        ->toBeTrue()
        ->and(AuditLog::query()->where('action', 'homepage_section.deleted')->exists())
        ->toBeTrue();

    $unprivileged = homepageAdmin(AdminPermission::HomepageView);
    $this->actingAs($unprivileged)
        ->put(route('admin.homepage-sections.update', $duplicate), [
            'name' => 'Forbidden',
            'slug' => 'forbidden-section',
            'layout_type' => 'list',
            'source_type' => 'latest',
            'max_items' => 5,
            'is_active' => true,
        ])
        ->assertForbidden();
});
