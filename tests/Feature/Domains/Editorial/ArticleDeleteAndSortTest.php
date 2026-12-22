<?php

use App\Domains\Analytics\Models\ArticleView;
use App\Domains\Audit\Models\AuditLog;
use App\Domains\BreakingNews\Models\BreakingNews;
use App\Domains\Editorial\Actions\ArchiveArticle;
use App\Domains\Editorial\Actions\DeleteArticle;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Exceptions\ArticleStateException;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Models\ArticleSlugHistory;
use App\Domains\Homepage\Models\HomepageItem;
use App\Domains\Homepage\Models\HomepageSection;
use App\Domains\Identity\Enums\AdminPermission;
use App\Domains\Identity\Models\User;
use App\Domains\Media\Models\Media;
use App\Domains\Readers\Models\Reader;
use App\Domains\Taxonomy\Models\Category;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Factories\Sequence;
use Illuminate\Database\Events\QueryExecuted;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;

function articleDeleteManager(): User
{
    return grantAdminPermissions(
        User::factory()->create(),
        AdminPermission::ArticlesDelete,
    );
}

it('denies article deletion to guests, readers, and staff without the permission', function (): void {
    $article = Article::factory()->create(['status' => ArticleStatus::Archived]);
    $url = route('admin.articles.destroy', $article);

    $this->delete($url)->assertRedirect(route('login'));

    $reader = Reader::factory()->create();
    $this->actingAs($reader, 'reader')->delete($url)->assertForbidden();

    $this->actingAs(User::factory()->create())->delete($url)->assertForbidden();

    expect($article->fresh())->not->toBeNull();
});

it('archives before deletion, preserves dependent history, invalidates public caches, and restores only as archived', function (): void {
    Cache::flush();
    $staff = articleDeleteManager();
    $this->actingAs($staff);
    $media = Media::factory()->create();
    $article = Article::factory()->create([
        'title' => 'Archived article lifecycle',
        'slug' => 'archived-article-lifecycle',
        'status' => ArticleStatus::Published,
        'published_at' => now()->subHour(),
        'featured_media_id' => $media->getKey(),
    ]);
    $section = HomepageSection::query()->create([
        'name' => 'Delete test section',
        'slug' => 'delete-test-section',
        'layout_type' => 'list',
        'source_type' => 'manual',
        'display_order' => 1,
        'max_items' => 3,
        'is_active' => true,
    ]);
    HomepageItem::query()->create([
        'section_id' => $section->getKey(),
        'article_id' => $article->getKey(),
        'display_order' => 1,
    ]);
    $breakingNews = BreakingNews::query()->create([
        'article_id' => $article->getKey(),
        'display_order' => 1,
        'is_active' => true,
    ]);
    $comment = $article->comments()->create([
        'guest_name' => 'Reader',
        'guest_email' => 'reader@example.test',
        'body' => 'Existing comment',
        'status' => 'approved',
    ]);
    $view = ArticleView::query()->create([
        'article_id' => $article->getKey(),
        'viewed_at' => now(),
        'visitor_hash' => hash('sha256', 'article-delete-view'),
    ]);
    ArticleSlugHistory::query()->create([
        'article_id' => $article->getKey(),
        'old_slug' => 'article-before-lifecycle',
        'new_slug' => $article->slug,
        'changed_by' => $staff->getKey(),
        'created_at' => now(),
    ]);

    app(ArchiveArticle::class)->handle($article, $staff);
    expect(HomepageItem::query()->where('article_id', $article->getKey())->exists())->toBeFalse()
        ->and($breakingNews->fresh()->is_active)->toBeFalse();

    Cache::put('article:'.$article->getKey(), ['stale']);
    Cache::put('home:v2', ['stale']);
    Cache::put('breaking:live:v1', ['stale']);
    Cache::put('public:seo-cache-version', 0);

    $this->delete(route('admin.articles.destroy', $article))
        ->assertRedirect(route('admin.articles.index'));

    $deleted = Article::withTrashed()->findOrFail($article->getKey());
    expect($deleted->trashed())->toBeTrue()
        ->and($deleted->status)->toBe(ArticleStatus::Archived)
        ->and($comment->fresh())->not->toBeNull()
        ->and($view->fresh())->not->toBeNull()
        ->and(Cache::has('article:'.$article->getKey()))->toBeFalse()
        ->and(Cache::has('home:v2'))->toBeFalse()
        ->and(Cache::has('breaking:live:v1'))->toBeFalse()
        ->and((int) Cache::get('public:seo-cache-version'))->toBe(1)
        ->and(AuditLog::query()->where('action', 'article.deleted')
            ->where('entity_id', $article->getKey())->exists())->toBeTrue();

    $this->get(route('public.articles.show', [
        'id' => $article->getKey(),
        'slug' => 'article-before-lifecycle',
    ]))->assertNotFound();
    $this->get(route('public.articles.show', [
        'id' => $article->getKey(),
        'slug' => $article->slug,
    ]))->assertNotFound();
    $this->get(route('public.sitemap.news'))
        ->assertOk()
        ->assertDontSee(route('public.articles.show', [
            'id' => $article->getKey(),
            'slug' => $article->slug,
        ]));
    $this->get(route('public.sitemap.articles', [
        'year' => now()->year,
        'month' => now()->format('m'),
    ]))
        ->assertOk()
        ->assertDontSee(route('public.articles.show', [
            'id' => $article->getKey(),
            'slug' => $article->slug,
        ]));
    $this->get(route('public.rss'))
        ->assertOk()
        ->assertDontSee('Archived article lifecycle');
    $this->get(route('public.search', ['q' => 'Archived article lifecycle']))
        ->assertInertia(fn (Assert $page) => $page->has('articles.data', 0));

    $this->post(route('admin.articles.restore-deleted', $article->getKey()))
        ->assertRedirect(route('admin.articles.index', ['view' => 'deleted']));

    expect($deleted->fresh()->trashed())->toBeFalse()
        ->and($deleted->fresh()->status)->toBe(ArticleStatus::Archived)
        ->and(AuditLog::query()->where('action', 'article.restored')
            ->where('entity_id', $article->getKey())->exists())->toBeTrue();
});

it('rejects deleting a non-archived article with the localized archive-first domain error', function (): void {
    $staff = articleDeleteManager();
    $article = Article::factory()->create(['status' => ArticleStatus::Published]);

    expect(fn () => app(DeleteArticle::class)->handle($article, $staff))
        ->toThrow(ArticleStateException::class, __('admin.errors.article_archive_first'));

    expect($article->fresh())->not->toBeNull()
        ->and(AuditLog::query()->where('action', 'article.deleted')->exists())->toBeFalse();
});

it('separates deleted articles from the normal index and requires delete permission for the deleted tab', function (): void {
    $staff = articleDeleteManager();
    $active = Article::factory()->create(['status' => ArticleStatus::Archived]);
    $deleted = Article::factory()->create(['status' => ArticleStatus::Archived]);
    app(DeleteArticle::class)->handle($deleted, $staff);

    $this->actingAs($staff)
        ->get(route('admin.articles.index'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('filters.view', 'active')
            ->where('articles.total', 1)
            ->where('articles.data.0.id', $active->getKey()));

    $this->get(route('admin.articles.index', ['view' => 'deleted']))
        ->assertInertia(fn (Assert $page) => $page
            ->where('filters.view', 'deleted')
            ->where('articles.total', 1)
            ->where('articles.data.0.id', $deleted->getKey())
            ->where('articles.data.0.edit_url', null)
            ->where('articles.data.0.show_url', null));

    $this->actingAs(grantAdminPermissions(User::factory()->create(), AdminPermission::ArticlesView))
        ->get(route('admin.articles.index', ['view' => 'deleted']))
        ->assertForbidden();
});

it('sorts articles only by the allowed fields, falls back safely, and keeps pagination stable', function (): void {
    $staff = grantAdminPermissions(User::factory()->create(), AdminPermission::ArticlesView);
    $category = Category::factory()->create();
    $base = CarbonImmutable::parse('2026-01-01 00:00:00', 'UTC');
    $articles = Article::factory()
        ->count(501)
        ->sequence(fn (Sequence $sequence): array => [
            'title' => sprintf('Sort article %03d', $sequence->index + 1),
            'slug' => sprintf('sort-article-%03d', $sequence->index + 1),
            'status' => ArticleStatus::Published,
            'published_at' => $base->addSeconds($sequence->index),
            'go_live_at' => $base->addSeconds($sequence->index * 2),
            'created_at' => $base->addSeconds($sequence->index * 3),
            'updated_at' => $base->addSeconds($sequence->index * 4),
        ])
        ->create([
            'author_id' => $staff->getKey(),
            'category_id' => $category->getKey(),
        ]);
    $firstId = (int) $articles->first()->getKey();
    $lastId = (int) $articles->last()->getKey();

    $this->actingAs($staff);
    $capturedQueries = [];
    DB::listen(static function (QueryExecuted $query) use (&$capturedQueries): void {
        $sql = strtolower($query->sql);
        if (str_starts_with($sql, 'select') && str_contains($sql, 'from `articles`') && str_contains($sql, ' order by ')) {
            $capturedQueries[] = $query;
        }
    });

    foreach (['published_at', 'go_live_at', 'updated_at', 'created_at', 'title'] as $sort) {
        $response = $this->get(route('admin.articles.index', [
            'sort' => $sort,
            'direction' => 'asc',
        ]));
        $response->assertInertia(fn (Assert $page) => $page
            ->where('filters.sort', $sort)
            ->where('filters.direction', 'asc')
            ->where('articles.data.0.id', $firstId));
    }

    $this->get(route('admin.articles.index', [
        'sort' => 'unsafe_column',
        'direction' => 'asc',
    ]))->assertInertia(fn (Assert $page) => $page
        ->where('filters.sort', 'published_at')
        ->where('filters.direction', 'desc')
        ->where('articles.data.0.id', $lastId));

    $this->get(route('admin.articles.index', [
        'sort' => 'title',
        'direction' => 'sideways',
    ]))->assertInertia(fn (Assert $page) => $page
        ->where('filters.sort', 'published_at')
        ->where('filters.direction', 'desc'));

    $sortQueries = [];
    foreach ($capturedQueries as $query) {
        foreach (['published_at', 'go_live_at', 'updated_at', 'created_at', 'title'] as $sort) {
            if (str_contains(strtolower($query->sql), 'order by `'.$sort.'`')) {
                $sortQueries[$sort] = $query;
            }
        }
    }

    foreach (['published_at', 'go_live_at', 'updated_at', 'created_at', 'title'] as $sort) {
        expect($sortQueries)->toHaveKey($sort);
        $plan = DB::select('EXPLAIN '.$sortQueries[$sort]->sql, $sortQueries[$sort]->bindings)[0];
        expect($plan)->not->toBeNull();
    }

    $pageIds = [];
    $lastPage = (int) ceil(501 / 20);
    for ($page = 1; $page <= $lastPage; $page++) {
        $response = $this->get(route('admin.articles.index', [
            'sort' => 'title',
            'direction' => 'asc',
            'page' => $page,
        ]));
        preg_match(
            '/<script data-page="app" type="application\\/json">(.*?)<\\/script>/s',
            $response->getContent(),
            $matches,
        );
        $pageData = json_decode($matches[1] ?? '', true, 512, JSON_THROW_ON_ERROR);
        array_push($pageIds, ...array_column($pageData['props']['articles']['data'], 'id'));
    }

    expect(count($pageIds))->toBe(501)
        ->and(count(array_unique($pageIds)))->toBe(501)
        ->and($pageIds)->toBe($articles->pluck('id')->map(static fn (int|string $id): int => (int) $id)->all());
});

it('uses descending id as the stable secondary sort for tied values', function (): void {
    $staff = grantAdminPermissions(User::factory()->create(), AdminPermission::ArticlesView);
    $articles = Article::factory()->count(3)->create([
        'author_id' => $staff->getKey(),
        'title' => 'Tied article title',
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);

    $this->actingAs($staff)
        ->get(route('admin.articles.index', [
            'sort' => 'title',
            'direction' => 'asc',
        ]))
        ->assertInertia(fn (Assert $page) => $page
            ->where('articles.data.0.id', $articles[2]->getKey())
            ->where('articles.data.1.id', $articles[1]->getKey())
            ->where('articles.data.2.id', $articles[0]->getKey()));
});
