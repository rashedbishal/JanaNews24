<?php

use App\Domains\Audit\Models\AuditLog;
use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Enums\AdminPermission;
use App\Domains\Identity\Models\User;
use App\Domains\Media\Models\Media;
use App\Domains\Taxonomy\Enums\CategoryKind;
use App\Domains\Taxonomy\Models\Category;
use App\Domains\Taxonomy\Models\Tag;
use App\Domains\Taxonomy\Services\NavigationBuilder;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

beforeEach(function (): void {
    $user = grantAdminPermissions(
        User::factory()->create(),
        AdminPermission::CategoriesView,
        AdminPermission::CategoriesCreate,
        AdminPermission::CategoriesEdit,
        AdminPermission::CategoriesDelete,
        AdminPermission::CategoriesReorder,
        AdminPermission::TagsView,
        AdminPermission::TagsCreate,
        AdminPermission::TagsEdit,
        AdminPermission::TagsDelete,
    );
    $this->actingAs($user);
});

function categoryPayload(array $overrides = []): array
{
    return [
        'name' => 'সংবাদ বিভাগ',
        'name_en' => 'News Section',
        'slug' => 'news-section',
        'parent_id' => null,
        'description' => null,
        'image_media_id' => null,
        'kind' => CategoryKind::Editorial->value,
        'route_key' => null,
        'show_in_menu' => true,
        'is_active' => true,
        ...$overrides,
    ];
}

it('rejects assigning a descendant as a category parent', function (): void {
    $parent = Category::factory()->create();
    $child = Category::factory()->create(['parent_id' => $parent->id]);

    $this->put(
        route('admin.categories.update', $parent),
        categoryPayload(['parent_id' => $child->id, 'slug' => 'updated-parent']),
    )->assertSessionHasErrors('parent_id');
});

it('rejects soft-deleted category images', function (): void {
    $image = Media::factory()->create();
    $image->delete();

    $this->post(
        route('admin.categories.store'),
        categoryPayload([
            'slug' => 'deleted-category-image',
            'image_media_id' => $image->getKey(),
        ]),
    )->assertSessionHasErrors('image_media_id');
});

it('rejects system-view categories as parents and article categories', function (): void {
    $systemView = Category::factory()->create([
        'kind' => CategoryKind::SystemView->value,
        'route_key' => 'home',
    ]);

    $this->post(
        route('admin.categories.store'),
        categoryPayload([
            'name' => 'শিশু বিভাগ',
            'slug' => 'child-section',
            'parent_id' => $systemView->id,
        ]),
    )->assertSessionHasErrors('parent_id');

    $article = Article::factory()->create();
    $article->category_id = $systemView->id;

    expect(fn () => $article->save())
        ->toThrow(ValidationException::class);
});

it('refuses to delete categories with children or article usage', function (): void {
    $parent = Category::factory()->create();
    Category::factory()->create(['parent_id' => $parent->id]);

    $this->delete(route('admin.categories.destroy', $parent))
        ->assertSessionHasErrors('category');
    expect($parent->fresh())->not->toBeNull();

    $usedCategory = Category::factory()->create();
    Article::factory()->create(['category_id' => $usedCategory->id]);

    $this->delete(route('admin.categories.destroy', $usedCategory))
        ->assertSessionHasErrors('category');
    expect($usedCategory->fresh())->not->toBeNull();
});

it('allows deleting a category referenced only by a soft-deleted article without losing its stored category ids', function (): void {
    $category = Category::factory()->create();
    $article = Article::factory()->create(['category_id' => $category->getKey()]);
    $article->categories()->attach($category->getKey(), ['is_primary' => true]);
    $article->delete();

    $this->delete(route('admin.categories.destroy', $category))
        ->assertRedirect(route('admin.categories.index'));

    expect(Category::withTrashed()->findOrFail($category->getKey())->trashed())
        ->toBeTrue()
        ->and($article->fresh()->trashed())->toBeTrue()
        ->and(Article::withTrashed()->findOrFail($article->getKey())->category_id)
        ->toBe($category->getKey())
        ->and(DB::table('article_categories')
            ->where('article_id', $article->getKey())
            ->where('category_id', $category->getKey())
            ->exists())->toBeTrue();
});

it('persists category reordering and audits the change', function (): void {
    $first = Category::factory()->create(['display_order' => 1]);
    $second = Category::factory()->create(['display_order' => 2]);
    $third = Category::factory()->create(['display_order' => 3]);
    Cache::put(NavigationBuilder::CACHE_KEY, ['cached'], 60);

    $this->post(route('admin.categories.reorder'), [
        'order' => [$third->id, $first->id, $second->id],
    ])->assertRedirect(route('admin.categories.index'));

    expect(Category::query()->orderBy('display_order')->pluck('id')->all())
        ->toBe([$third->id, $first->id, $second->id])
        ->and(Cache::has(NavigationBuilder::CACHE_KEY))->toBeFalse()
        ->and(AuditLog::query()->where('action', 'category.reordered')->exists())
        ->toBeTrue();
});

it('creates, updates, and deletes categories with audit entries', function (): void {
    $this->post(
        route('admin.categories.store'),
        categoryPayload(['slug' => 'created-section']),
    )->assertRedirect();

    $category = Category::query()->where('slug', 'created-section')->firstOrFail();

    $this->put(
        route('admin.categories.update', $category),
        categoryPayload(['slug' => 'updated-section']),
    )->assertRedirect();
    $this->delete(route('admin.categories.destroy', $category))
        ->assertRedirect(route('admin.categories.index'));

    expect(AuditLog::query()->whereIn('action', [
        'category.created',
        'category.updated',
        'category.deleted',
    ])->orderBy('id')->pluck('action')->all())->toBe([
        'category.created',
        'category.updated',
        'category.deleted',
    ]);
});

it('limits tag autocomplete to twenty matching id-name records', function (): void {
    Tag::factory()->count(21)->sequence(
        ...array_map(
            static fn (int $number): array => [
                'name' => "Searchable {$number}",
                'slug' => "searchable-{$number}",
            ],
            range(1, 21),
        ),
    )->create();

    $this->get(route('admin.tags.search', ['q' => 'Searchable']))
        ->assertOk()
        ->assertJsonCount(20)
        ->assertJsonStructure([['id', 'name']]);
});

it('supports tag create, update, and deletion from live article pivots', function (): void {
    $this->post(route('admin.tags.store'), [
        'name' => 'প্রযুক্তি',
        'slug' => 'technology',
    ])->assertRedirect(route('admin.tags.index'));

    $tag = Tag::query()->where('slug', 'technology')->firstOrFail();
    $this->put(route('admin.tags.update', $tag), [
        'name' => 'প্রযুক্তি সংবাদ',
        'slug' => 'technology-news',
    ])->assertRedirect(route('admin.tags.index'));

    $article = Article::factory()->create();
    $article->tags()->attach($tag);

    $this->delete(route('admin.tags.destroy', $tag))
        ->assertRedirect(route('admin.tags.index'));

    expect(Tag::query()->whereKey($tag->id)->exists())->toBeFalse()
        ->and(DB::table('article_tags')->where('tag_id', $tag->id)->exists())->toBeFalse();
});
