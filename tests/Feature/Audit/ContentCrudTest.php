<?php

use App\Domains\Contributors\Models\Contributor;
use App\Domains\Editorial\Actions\PostArticle;
use App\Domains\Editorial\Actions\PublishDueArticles;
use App\Domains\Editorial\Actions\UpdateArticle;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Models\ArticleSlugHistory;
use App\Domains\Identity\Enums\AdminPermission;
use App\Domains\Identity\Models\User;
use App\Domains\Taxonomy\Enums\CategoryKind;
use App\Domains\Taxonomy\Models\Category;
use App\Domains\Taxonomy\Models\Tag;
use Illuminate\Support\Facades\Route;

function auditContentStaff(): User
{
    return grantAdminPermissions(
        User::factory()->create(),
        AdminPermission::ArticlesView,
        AdminPermission::ArticlesCreate,
        AdminPermission::ArticlesEdit,
        AdminPermission::ArticlesArchive,
        AdminPermission::ArticlesCorrect,
        AdminPermission::CategoriesView,
        AdminPermission::CategoriesCreate,
        AdminPermission::CategoriesEdit,
        AdminPermission::CategoriesDelete,
        AdminPermission::TagsView,
        AdminPermission::TagsCreate,
        AdminPermission::TagsEdit,
        AdminPermission::TagsDelete,
        AdminPermission::ContributorsView,
        AdminPermission::ContributorsCreate,
        AdminPermission::ContributorsEdit,
        AdminPermission::ContributorsDelete,
    );
}

/**
 * @return array<string, mixed>
 */
function auditArticleData(Category $category, Contributor $contributor, string $slug = 'audit-article'): array
{
    return [
        'title' => 'অডিট সংবাদ',
        'slug' => $slug,
        'body' => [
            'type' => 'doc',
            'content' => [[
                'type' => 'paragraph',
                'content' => [['type' => 'text', 'text' => 'অডিটের মূল লেখা']],
            ]],
        ],
        'primary_category_id' => $category->getKey(),
        'secondary_category_ids' => [],
        'tag_ids' => [],
        'authors' => [[
            'contributor_id' => $contributor->getKey(),
            'contribution' => null,
        ]],
        'locations' => [],
        'is_sponsored' => false,
        'allow_comments' => true,
        'priority' => 0,
        'status' => ArticleStatus::Published->value,
    ];
}

it('rejects past and exact-current-minute scheduling', function (): void {
    $staff = auditContentStaff();
    $category = Category::factory()->create(['kind' => CategoryKind::Editorial->value]);
    $contributor = Contributor::factory()->create();
    $data = auditArticleData($category, $contributor, 'date-boundary-audit');

    $past = now('Asia/Dhaka')->subHour()->format('Y-m-d\TH:i');
    $data['status'] = ArticleStatus::Scheduled->value;
    $data['go_live_at'] = $past;

    $this->actingAs($staff)
        ->post(route('admin.articles.direct.store'), $data)
        ->assertSessionHasErrors('go_live_at');

    $exactMinute = now('Asia/Dhaka')->format('Y-m-d\TH:i');
    $data['slug'] = 'exact-minute-audit';
    $data['go_live_at'] = $exactMinute;

    $this->actingAs($staff)
        ->post(route('admin.articles.direct.store'), $data)
        ->assertSessionHasErrors('go_live_at');

    expect(Article::query()->count())->toBe(0);
});

it('rejects a public date later than go-live', function (): void {
    $staff = auditContentStaff();
    $category = Category::factory()->create(['kind' => CategoryKind::Editorial->value]);
    $contributor = Contributor::factory()->create();
    $data = auditArticleData($category, $contributor, 'public-date-audit');
    $data['status'] = ArticleStatus::Scheduled->value;
    $data['go_live_at'] = now('Asia/Dhaka')->addDay()->format('Y-m-d\TH:i');
    $data['published_at'] = now('Asia/Dhaka')->addDays(2)->format('Y-m-d\TH:i');

    $this->actingAs($staff)
        ->post(route('admin.articles.direct.store'), $data)
        ->assertSessionHasErrors('published_at');

    expect(Article::query()->count())->toBe(0);
});

it('updates live pivots and creates append-only slug history on slug change', function (): void {
    $staff = auditContentStaff();
    $category = Category::factory()->create(['kind' => CategoryKind::Editorial->value]);
    $secondary = Category::factory()->create(['kind' => CategoryKind::Editorial->value]);
    $tag = Tag::factory()->create();
    $contributor = Contributor::factory()->create();

    $data = auditArticleData($category, $contributor, 'audit-old-slug');
    $data['secondary_category_ids'] = [$secondary->getKey()];
    $data['tag_ids'] = [$tag->getKey()];

    $article = app(PostArticle::class)->handle($staff, $data);

    expect($article->categories()->count())->toBe(2)
        ->and($article->tags()->count())->toBe(1)
        ->and($article->authors()->count())->toBe(1);

    $updatedData = auditArticleData($category, $contributor, 'audit-new-slug');
    $updatedData['authors'] = [];
    $updatedData['secondary_category_ids'] = [];
    $updatedData['tag_ids'] = [];

    $updated = app(UpdateArticle::class)->handle($article, $staff, $updatedData);

    expect($updated->categories()->count())->toBe(1)
        ->and($updated->tags()->count())->toBe(0)
        ->and($updated->authors()->count())->toBe(0)
        ->and(ArticleSlugHistory::query()
            ->where('article_id', $article->getKey())
            ->where('old_slug', 'audit-old-slug')
            ->where('new_slug', 'audit-new-slug')
            ->exists())->toBeTrue();

    $this->actingAs($staff)
        ->get(route('public.articles.show', [
            'id' => $article->getKey(),
            'slug' => 'audit-old-slug',
        ]))
        ->assertRedirect(route('public.articles.show', [
            'id' => $article->getKey(),
            'slug' => 'audit-new-slug',
        ]), 301);
});

it('publishes two due articles once and then remains idempotent', function (): void {
    $staff = auditContentStaff();
    $category = Category::factory()->create(['kind' => CategoryKind::Editorial->value]);
    $contributor = Contributor::factory()->create();

    foreach ([1, 2] as $number) {
        $data = auditArticleData($category, $contributor, "due-audit-{$number}");
        $data['status'] = ArticleStatus::Scheduled->value;
        $data['go_live_at'] = now('Asia/Dhaka')->addHour()->format('Y-m-d\TH:i');
        $article = app(PostArticle::class)->handle($staff, $data);
        $article->forceFill([
            'go_live_at' => now('UTC')->subMinutes(5),
        ])->save();
    }

    $publisher = app(PublishDueArticles::class);
    expect($publisher->handle())->toBe(2)
        ->and($publisher->handle())->toBe(0)
        ->and(Article::query()
            ->whereIn('slug', ['due-audit-1', 'due-audit-2'])
            ->where('status', ArticleStatus::Published->value)
            ->count())->toBe(2);
});

it('rejects changes that mutate a system-view category kind and route key', function (): void {
    $staff = auditContentStaff();
    $system = Category::factory()->create([
        'kind' => CategoryKind::SystemView->value,
        'route_key' => 'home',
    ]);

    $this->actingAs($staff)
        ->from(route('admin.categories.edit', $system))
        ->put(route('admin.categories.update', $system), [
            'name' => 'Changed system view',
            'name_en' => 'Changed system view',
            'slug' => 'changed-system-view',
            'parent_id' => null,
            'description' => null,
            'image_media_id' => null,
            'kind' => CategoryKind::Editorial->value,
            'route_key' => null,
            'show_in_menu' => true,
            'is_active' => true,
        ])
        ->assertSessionHasErrors(['kind', 'route_key', 'slug']);

    expect($system->fresh()->kind)->toBe(CategoryKind::SystemView)
        ->and($system->fresh()->route_key)->toBe('home');
});

it('refuses deletion of an unused system-view category', function (): void {
    $staff = auditContentStaff();
    $system = Category::factory()->create([
        'kind' => CategoryKind::SystemView->value,
        'route_key' => 'latest',
    ]);

    $this->actingAs($staff)
        ->delete(route('admin.categories.destroy', $system))
        ->assertSessionHasErrors('category');

    expect(Category::query()->find($system->getKey()))->not->toBeNull();
});

it('provides permission-protected delete and restore routes for articles', function (): void {
    $deleteRoute = Route::getRoutes()->getByName('admin.articles.destroy');
    $restoreRoute = Route::getRoutes()->getByName('admin.articles.restore-deleted');

    expect($deleteRoute)->not->toBeNull()
        ->and($deleteRoute?->gatherMiddleware())->toContain('permission:articles.delete')
        ->and($restoreRoute)->not->toBeNull()
        ->and($restoreRoute?->gatherMiddleware())->toContain('permission:articles.delete')
        ->and(file_exists(app_path('Domains/Editorial/Actions/DeleteArticle.php')))->toBeTrue();
});
