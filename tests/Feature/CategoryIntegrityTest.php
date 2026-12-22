<?php

use App\Domains\Editorial\Models\Article;
use App\Domains\Homepage\Enums\HomepageSourceType;
use App\Domains\Homepage\Models\HomepageSection;
use App\Domains\Homepage\Services\HomepageBuilder;
use App\Domains\Identity\Enums\AdminPermission;
use App\Domains\Identity\Models\User;
use App\Domains\Taxonomy\Actions\CreateCategory;
use App\Domains\Taxonomy\Actions\ReorderCategories;
use App\Domains\Taxonomy\Actions\UpdateCategory;
use App\Domains\Taxonomy\Enums\CategoryKind;
use App\Domains\Taxonomy\Exceptions\ProtectedSystemViewCategoryException;
use App\Domains\Taxonomy\Models\Category;
use App\Domains\Taxonomy\Services\NavigationBuilder;
use App\Domains\Taxonomy\Support\SystemViewCategories;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;

function categoryIntegrityStaff(): User
{
    return grantAdminPermissions(
        User::factory()->create(),
        AdminPermission::CategoriesView,
        AdminPermission::CategoriesCreate,
        AdminPermission::CategoriesEdit,
        AdminPermission::CategoriesDelete,
        AdminPermission::CategoriesReorder,
        AdminPermission::HomepageView,
    );
}

/**
 * @param  array<string, mixed>  $overrides
 * @return array<string, mixed>
 */
function systemCategoryPayload(Category $system, array $overrides = []): array
{
    return [
        'name' => $system->name,
        'name_en' => $system->name_en,
        'slug' => $system->slug,
        'parent_id' => $system->parent_id,
        'description' => $system->description,
        'image_media_id' => $system->image_media_id,
        'kind' => CategoryKind::SystemView->value,
        'route_key' => $system->route_key,
        'show_in_menu' => $system->show_in_menu,
        'is_active' => $system->is_active,
        ...$overrides,
    ];
}

it('rejects changing kind, route_key, parent_id, or slug on a system-view category', function (string $field, mixed $value): void {
    $staff = categoryIntegrityStaff();
    $editorial = Category::factory()->create(['kind' => CategoryKind::Editorial->value]);
    $system = Category::factory()->create([
        'kind' => CategoryKind::SystemView->value,
        'route_key' => 'home',
        'slug' => 'home-system-view',
        'parent_id' => null,
    ]);

    $replacement = $value === '__parent__' ? $editorial->getKey() : $value;

    $this->actingAs($staff)
        ->from(route('admin.categories.edit', $system))
        ->put(route('admin.categories.update', $system), systemCategoryPayload($system, [
            $field => $replacement,
        ]))
        ->assertSessionHasErrors($field);

    $fresh = $system->fresh();
    expect($fresh->kind)->toBe(CategoryKind::SystemView)
        ->and($fresh->route_key)->toBe('home')
        ->and($fresh->slug)->toBe('home-system-view')
        ->and($fresh->parent_id)->toBeNull();
})->with([
    'kind' => ['kind', CategoryKind::Editorial->value],
    'route_key' => ['route_key', 'latest'],
    'parent_id' => ['parent_id', '__parent__'],
    'slug' => ['slug', 'renamed-home'],
]);

it('allows editing safe metadata fields on a system-view category', function (): void {
    $staff = categoryIntegrityStaff();
    $system = Category::factory()->create([
        'name' => 'প্রচ্ছদ',
        'kind' => CategoryKind::SystemView->value,
        'route_key' => 'home',
        'slug' => 'home',
        'is_active' => true,
        'show_in_menu' => true,
    ]);

    $this->actingAs($staff)
        ->put(route('admin.categories.update', $system), systemCategoryPayload($system, [
            'name' => 'মূল পাতা',
            'name_en' => 'Home Page',
            'description' => 'Updated description',
            'show_in_menu' => false,
            'is_active' => false,
        ]))
        ->assertRedirect(route('admin.categories.edit', $system));

    $fresh = $system->fresh();
    expect($fresh->name)->toBe('মূল পাতা')
        ->and($fresh->name_en)->toBe('Home Page')
        ->and($fresh->description)->toBe('Updated description')
        ->and($fresh->show_in_menu)->toBeFalse()
        ->and($fresh->is_active)->toBeFalse()
        ->and($fresh->kind)->toBe(CategoryKind::SystemView)
        ->and($fresh->route_key)->toBe('home')
        ->and($fresh->slug)->toBe('home');
});

it('rejects creating a new system view or converting an editorial category into one', function (): void {
    $staff = categoryIntegrityStaff();

    $this->actingAs($staff)
        ->post(route('admin.categories.store'), [
            'name' => 'Fake system',
            'name_en' => 'Fake system',
            'slug' => 'fake-system',
            'parent_id' => null,
            'description' => null,
            'image_media_id' => null,
            'kind' => CategoryKind::SystemView->value,
            'route_key' => 'custom-system',
            'show_in_menu' => true,
            'is_active' => true,
        ])
        ->assertSessionHasErrors('kind');

    $editorial = Category::factory()->create([
        'kind' => CategoryKind::Editorial->value,
        'slug' => 'editorial-item',
    ]);

    $this->actingAs($staff)
        ->put(route('admin.categories.update', $editorial), [
            'name' => $editorial->name,
            'name_en' => $editorial->name_en,
            'slug' => $editorial->slug,
            'parent_id' => null,
            'description' => null,
            'image_media_id' => null,
            'kind' => CategoryKind::SystemView->value,
            'route_key' => 'home',
            'show_in_menu' => true,
            'is_active' => true,
        ])
        ->assertSessionHasErrors('kind');

    expect(fn () => app(CreateCategory::class)->handle([
        'name' => 'Bypass',
        'slug' => 'bypass-system',
        'kind' => CategoryKind::SystemView->value,
        'route_key' => 'bypass',
        'show_in_menu' => true,
        'is_active' => true,
    ]))->toThrow(ValidationException::class);

    expect(fn () => app(UpdateCategory::class)->handle($editorial, [
        'kind' => CategoryKind::SystemView->value,
        'route_key' => 'home',
    ]))->toThrow(ValidationException::class);
});

it('enforces the model guard against mutating or deleting a system-view category', function (): void {
    $editorial = Category::factory()->create(['kind' => CategoryKind::Editorial->value]);
    $system = Category::factory()->create([
        'kind' => CategoryKind::SystemView->value,
        'route_key' => 'videos',
    ]);

    expect(function () use ($system): void {
        $system->kind = CategoryKind::Editorial;
        $system->save();
    })->toThrow(ProtectedSystemViewCategoryException::class);

    $system->refresh();
    expect(function () use ($system): void {
        $system->route_key = 'photos';
        $system->save();
    })->toThrow(ProtectedSystemViewCategoryException::class);

    $system->refresh();
    expect(function () use ($system, $editorial): void {
        $system->parent_id = $editorial->getKey();
        $system->save();
    })->toThrow(ProtectedSystemViewCategoryException::class);

    $system->refresh();
    expect(fn () => $system->delete())
        ->toThrow(ProtectedSystemViewCategoryException::class);
});

it('enforces system-view protection in the update action even when bypassing the form request', function (): void {
    $system = Category::factory()->create([
        'kind' => CategoryKind::SystemView->value,
        'route_key' => 'latest',
        'slug' => 'latest',
    ]);

    expect(fn () => app(UpdateCategory::class)->handle($system, [
        'slug' => 'mutated-latest',
    ]))->toThrow(ValidationException::class);

    expect($system->fresh()->slug)->toBe('latest');
});

it('refuses deleting an unused system-view category and allows deleting an unused editorial category', function (): void {
    $staff = categoryIntegrityStaff();
    $system = Category::factory()->create([
        'kind' => CategoryKind::SystemView->value,
        'route_key' => 'breaking',
    ]);
    $editorial = Category::factory()->create([
        'kind' => CategoryKind::Editorial->value,
    ]);

    $this->actingAs($staff)
        ->delete(route('admin.categories.destroy', $system))
        ->assertSessionHasErrors('category');
    expect($system->fresh())->not->toBeNull();

    $this->actingAs($staff)
        ->delete(route('admin.categories.destroy', $editorial))
        ->assertRedirect(route('admin.categories.index'));
    expect(Category::query()->whereKey($editorial->getKey())->exists())
        ->toBeFalse()
        ->and(Category::withTrashed()->findOrFail($editorial->getKey())->trashed())
        ->toBeTrue();
});

it('prevents nesting system views via reorder', function (): void {
    $editorialParent = Category::factory()->create(['kind' => CategoryKind::Editorial->value]);
    $system = Category::factory()->create([
        'kind' => CategoryKind::SystemView->value,
        'route_key' => 'photos',
    ]);

    // Simulate corrupt nested parent_id via withoutSystemGuard, then verify reorder refuses it.
    Category::withoutSystemGuard(static function () use ($system, $editorialParent): void {
        $system->parent_id = $editorialParent->getKey();
        $system->save();
    });

    expect(fn () => app(ReorderCategories::class)->handle([$system->getKey()]))
        ->toThrow(ValidationException::class);
});

it('refuses deleting a category used by homepage sections and lists up to 3 section names', function (): void {
    $staff = categoryIntegrityStaff();
    $category = Category::factory()->create(['kind' => CategoryKind::Editorial->value]);

    foreach (['Alpha', 'Beta', 'Gamma', 'Delta'] as $index => $name) {
        HomepageSection::query()->create([
            'name' => $name,
            'slug' => strtolower($name),
            'layout_type' => 'category-block',
            'source_type' => HomepageSourceType::Category->value,
            'source_category_id' => $category->getKey(),
            'display_order' => $index + 1,
            'max_items' => 6,
            'is_active' => $index === 0,
        ]);
    }

    $this->actingAs($staff)
        ->delete(route('admin.categories.destroy', $category))
        ->assertSessionHasErrors('category');

    $message = (string) session('errors')->first('category');
    expect($message)
        ->toContain('Alpha')
        ->toContain('Beta')
        ->toContain('Gamma')
        ->not->toContain('Delta')
        ->and($category->fresh())->not->toBeNull();
});

it('skips broken category sections safely in HomepageBuilder and logs warning once per request', function (): void {
    Log::spy();
    $inactive = Category::factory()->create([
        'kind' => CategoryKind::Editorial->value,
        'is_active' => false,
    ]);
    HomepageSection::query()->create([
        'name' => 'Inactive category section',
        'slug' => 'inactive-category-section',
        'layout_type' => 'category-block',
        'source_type' => HomepageSourceType::Category->value,
        'source_category_id' => $inactive->getKey(),
        'display_order' => 1,
        'max_items' => 4,
        'is_active' => true,
    ]);
    HomepageSection::query()->create([
        'name' => 'Missing category section',
        'slug' => 'missing-category-section',
        'layout_type' => 'category-block',
        'source_type' => HomepageSourceType::Category->value,
        'source_category_id' => null,
        'display_order' => 2,
        'max_items' => 4,
        'is_active' => true,
    ]);

    Cache::forget(HomepageBuilder::CACHE_KEY);
    $sections = app(HomepageBuilder::class)->build();

    expect($sections)->toBe([]);
    Log::shouldHaveReceived('warning')->once();
});

it('invalidates the live homepage and navigation caches on category update and delete', function (): void {
    $staff = categoryIntegrityStaff();
    $category = Category::factory()->create(['kind' => CategoryKind::Editorial->value]);

    Cache::put(HomepageBuilder::CACHE_KEY, ['stale'], 60);
    Cache::put(NavigationBuilder::CACHE_KEY, ['stale'], 60);

    $this->actingAs($staff)
        ->put(route('admin.categories.update', $category), [
            'name' => 'Renamed category',
            'name_en' => 'Renamed category',
            'slug' => $category->slug,
            'parent_id' => null,
            'description' => null,
            'image_media_id' => null,
            'kind' => CategoryKind::Editorial->value,
            'route_key' => null,
            'show_in_menu' => true,
            'is_active' => false,
        ])
        ->assertRedirect();

    expect(Cache::has(HomepageBuilder::CACHE_KEY))->toBeFalse()
        ->and(Cache::has(NavigationBuilder::CACHE_KEY))->toBeFalse();

    Cache::put(HomepageBuilder::CACHE_KEY, ['stale'], 60);
    Cache::put(NavigationBuilder::CACHE_KEY, ['stale'], 60);

    $this->actingAs($staff)
        ->delete(route('admin.categories.destroy', $category))
        ->assertRedirect(route('admin.categories.index'));

    expect(Cache::has(HomepageBuilder::CACHE_KEY))->toBeFalse()
        ->and(Cache::has(NavigationBuilder::CACHE_KEY))->toBeFalse();
});

it('sends is_system and can_delete=false for system views and homepage-used categories', function (): void {
    $staff = categoryIntegrityStaff();
    $system = Category::factory()->create([
        'kind' => CategoryKind::SystemView->value,
        'route_key' => 'home',
    ]);
    $homepageCategory = Category::factory()->create([
        'kind' => CategoryKind::Editorial->value,
    ]);
    HomepageSection::query()->create([
        'name' => 'HP Section',
        'slug' => 'hp-section',
        'layout_type' => 'category-block',
        'source_type' => HomepageSourceType::Category->value,
        'source_category_id' => $homepageCategory->getKey(),
        'display_order' => 1,
        'max_items' => 5,
        'is_active' => true,
    ]);
    $deletable = Category::factory()->create([
        'kind' => CategoryKind::Editorial->value,
    ]);

    $this->actingAs($staff)
        ->get(route('admin.categories.index'))
        ->assertOk()
        ->assertInertia(function ($page) use ($system, $homepageCategory, $deletable): void {
            $items = collect($page->toArray()['props']['categories'])->keyBy('id');

            expect($items[$system->getKey()]['is_system'])->toBeTrue()
                ->and($items[$system->getKey()]['can_delete'])->toBeFalse()
                ->and($items[$homepageCategory->getKey()]['is_system'])->toBeFalse()
                ->and($items[$homepageCategory->getKey()]['can_delete'])->toBeFalse()
                ->and($items[$deletable->getKey()]['can_delete'])->toBeTrue();
        });
});

it('flags broken category sections in the admin homepage screen', function (): void {
    $staff = categoryIntegrityStaff();
    $inactive = Category::factory()->create([
        'kind' => CategoryKind::Editorial->value,
        'is_active' => false,
    ]);
    HomepageSection::query()->create([
        'name' => 'Broken Section',
        'slug' => 'broken-section',
        'layout_type' => 'category-block',
        'source_type' => HomepageSourceType::Category->value,
        'source_category_id' => $inactive->getKey(),
        'display_order' => 1,
        'max_items' => 5,
        'is_active' => true,
    ]);

    $this->actingAs($staff)
        ->get(route('admin.homepage.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('sections.0.source_category_warning', true));
});

it('reports and repairs missing or corrupted system-view categories via artisan command', function (): void {
    $mutated = Category::factory()->create([
        'name' => 'Broken home',
        'slug' => 'home',
        'kind' => CategoryKind::Editorial->value,
        'route_key' => null,
    ]);
    HomepageSection::query()->create([
        'name' => 'Orphan Section',
        'slug' => 'orphan-section',
        'layout_type' => 'category-block',
        'source_type' => HomepageSourceType::Category->value,
        'source_category_id' => null,
        'display_order' => 1,
        'max_items' => 5,
        'is_active' => true,
    ]);

    // Dry run must change nothing.
    Artisan::call('categories:repair-system-views');
    expect($mutated->fresh()->kind)->toBe(CategoryKind::Editorial)
        ->and(Category::query()->where('kind', CategoryKind::SystemView->value)->count())->toBe(0)
        ->and(Artisan::output())->toContain('Orphan Section');

    // Apply restores all 5 system views.
    Artisan::call('categories:repair-system-views', ['--apply' => true]);
    expect($mutated->fresh()->kind)->toBe(CategoryKind::SystemView)
        ->and($mutated->fresh()->route_key)->toBe('home')
        ->and(Category::query()->where('kind', CategoryKind::SystemView->value)->count())->toBe(count(SystemViewCategories::definitions()));
});

it('refuses assigning a system-view category to an article', function (): void {
    $system = Category::factory()->create([
        'kind' => CategoryKind::SystemView->value,
        'route_key' => 'home',
    ]);
    $article = Article::factory()->create();
    $article->category_id = $system->getKey();

    expect(fn () => $article->save())->toThrow(ValidationException::class);
});
