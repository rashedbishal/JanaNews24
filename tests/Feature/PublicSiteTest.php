<?php

use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Models\User;
use App\Domains\Taxonomy\Enums\CategoryKind;
use App\Domains\Taxonomy\Models\Category;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

it('shares ordered public navigation and server-provided homepage SEO', function (): void {
    Category::factory()->create([
        'name' => 'প্রচ্ছদ',
        'slug' => 'home',
        'kind' => CategoryKind::SystemView,
        'route_key' => 'home',
        'display_order' => 0,
    ]);

    $parent = Category::factory()->create([
        'name' => 'রাজনীতি',
        'slug' => 'politics',
        'kind' => CategoryKind::Editorial,
        'display_order' => 1,
    ]);

    Category::factory()->create([
        'parent_id' => $parent->getKey(),
        'name' => 'জাতীয়',
        'slug' => 'national',
        'kind' => CategoryKind::Editorial,
        'display_order' => 1,
    ]);

    Category::factory()->create([
        'name' => 'লুকানো',
        'slug' => 'hidden',
        'show_in_menu' => false,
        'display_order' => 2,
    ]);

    $this->get('/')
        ->assertOk()
        ->assertHeader('Cache-Control', 'max-age=60, public')
        ->assertHeaderMissing('Set-Cookie')
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/home')
            ->where('seo.title', 'প্রচ্ছদ')
            ->where('seo.canonical', route('public.home'))
            ->where('navigation.0.name', 'প্রচ্ছদ')
            ->where('navigation.0.href', '/')
            ->where('navigation.1.name', 'রাজনীতি')
            ->where('navigation.1.children.0.name', 'জাতীয়')
            ->missing('navigation.2')
            ->where('publicSite.name', 'JanaNews24')
            ->has('publicSite.footer_links', 4));
});

it('does not publicly cache authenticated public-page responses', function (): void {
    $this->actingAs(User::factory()->create())
        ->get('/')
        ->assertOk()
        ->assertHeader('Cache-Control', 'max-age=0, no-store, private');
});

it('provides article metadata and structured data from the published article', function (): void {
    $article = Article::factory()->create([
        'title' => 'প্রকাশিত সংবাদ',
        'slug' => 'published-news',
        'summary' => 'সংবাদের সংক্ষিপ্ত বিবরণ',
        'meta_title' => 'সংবাদের মেটা শিরোনাম',
        'meta_description' => 'সংবাদের মেটা বিবরণ',
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);

    $this->get(route('public.articles.show', [
        'id' => $article->getKey(),
        'slug' => $article->slug,
    ]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/article')
            ->where('seo.title', 'সংবাদের মেটা শিরোনাম')
            ->where('seo.description', 'সংবাদের মেটা বিবরণ')
            ->where('seo.type', 'article')
            ->where('seo.json_ld.headline', 'প্রকাশিত সংবাদ')
            ->where('article.canonical_url', route('public.articles.show', [
                'id' => $article->getKey(),
                'slug' => $article->slug,
            ])));
});

it('renders configured static pages and a Bangla Inertia not-found page', function (): void {
    $this->get('/pages/about')
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/static-page')
            ->where('page.title', 'আমাদের সম্পর্কে'));

    $this->get('/page-that-does-not-exist')
        ->assertNotFound()
        ->assertHeader('Cache-Control', 'max-age=0, no-store, private')
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/errors/404'));
});
