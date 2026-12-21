<?php

use App\Domains\Contributors\Models\Contributor;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Models\ArticleLocation;
use App\Domains\Geography\Models\District;
use App\Domains\Geography\Models\Division;
use App\Domains\Identity\Models\User;
use App\Domains\Media\Models\Media;
use App\Domains\Taxonomy\Enums\CategoryKind;
use App\Domains\Taxonomy\Models\Category;
use App\Domains\Taxonomy\Models\Tag;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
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

it('renders the public search page with an empty query instead of a redirect', function (): void {
    $this->get(route('public.search'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/search')
            ->where('query', '')
            ->where('articles.total', 0));
});

it('adds baseline browser security headers to public responses', function (): void {
    $this->get(route('public.home'))
        ->assertOk()
        ->assertHeader('X-Content-Type-Options', 'nosniff')
        ->assertHeader('X-Frame-Options', 'DENY')
        ->assertHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
        ->assertHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()')
        ->assertHeaderMissing('Strict-Transport-Security');
});

it('provides article metadata and structured data from the published article', function (): void {
    Cache::flush();
    $featuredMedia = Media::factory()->create([
        'storage_path' => 'news/published.jpg',
        'variants' => ['1200' => 'news/published-1200.jpg'],
    ]);
    $article = Article::factory()->create([
        'title' => 'প্রকাশিত সংবাদ',
        'slug' => 'published-news',
        'summary' => 'সংবাদের সংক্ষিপ্ত বিবরণ',
        'meta_title' => 'সংবাদের মেটা শিরোনাম',
        'meta_description' => 'সংবাদের মেটা বিবরণ',
        'status' => ArticleStatus::Published,
        'published_at' => now(),
        'featured_media_id' => $featuredMedia->getKey(),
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
            ->where('seo.author', null)
            ->where('seo.image', $featuredMedia->variantUrl(1200))
            ->where('seo.json_ld.@graph.0.headline', 'প্রকাশিত সংবাদ')
            ->where('seo.json_ld.@graph.0.author.0.@type', 'Organization')
            ->where('seo.json_ld.@graph.0.author.0.name', 'JanaNews24')
            ->where('seo.json_ld.@graph.0.publisher.name', 'JanaNews24')
            ->where('seo.json_ld.@graph.1.@type', 'BreadcrumbList')
            ->where('seo.json_ld.@graph.1.itemListElement.0.@type', 'ListItem')
            ->has('seo.json_ld.@graph.1.itemListElement', 3)
            ->has('article.authors', 0)
            ->missing('article.reporter_name')
            ->where('article.canonical_url', route('public.articles.show', [
                'id' => $article->getKey(),
                'slug' => $article->slug,
            ])));
});

it('hides unpublished and archived articles from public pages', function (): void {
    Cache::flush();
    $draft = Article::factory()->create([
        'slug' => 'unpublished-item',
        'status' => ArticleStatus::Archived,
    ]);
    $archived = Article::factory()->create([
        'slug' => 'archived-item',
        'status' => ArticleStatus::Archived,
    ]);

    $this->get(route('public.articles.show', [
        'id' => $draft->getKey(),
        'slug' => $draft->slug,
    ]))->assertNotFound();

    $this->get(route('public.articles.show', [
        'id' => $archived->getKey(),
        'slug' => $archived->slug,
    ]))->assertNotFound();
});

it('lists published articles from descendant and secondary categories only', function (): void {
    Cache::flush();
    $parent = Category::factory()->create(['slug' => 'current-affairs']);
    $child = Category::factory()->create([
        'parent_id' => $parent->getKey(),
        'slug' => 'national-affairs',
    ]);
    $other = Category::factory()->create(['slug' => 'sports']);
    $descendantArticle = Article::factory()->create([
        'category_id' => $child->getKey(),
        'status' => ArticleStatus::Published,
        'published_at' => now()->subMinute(),
        'title' => 'Descendant news',
    ]);
    $secondaryArticle = Article::factory()->create([
        'category_id' => $other->getKey(),
        'status' => ArticleStatus::Published,
        'published_at' => now(),
        'title' => 'Secondary category news',
    ]);
    $secondaryArticle->categories()->attach($parent->getKey(), ['is_primary' => false]);
    Article::factory()->create([
        'category_id' => $parent->getKey(),
        'status' => ArticleStatus::Archived,
        'title' => 'Unpublished category news',
    ]);

    $this->get(route('public.categories.show', ['slug' => $parent->slug]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/listing')
            ->where('title', $parent->name)
            ->has('articles.data', 2)
            ->where('articles.data.0.id', $secondaryArticle->getKey())
            ->where('articles.data.1.id', $descendantArticle->getKey())
            ->where('chips.0.slug', $child->slug)
            ->missing('articles.data.2'));
});

it('serves latest, tag, location, and contributor article listings', function (): void {
    Cache::flush();
    $article = Article::factory()->create([
        'slug' => 'dhaka-public-news',
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);
    $tag = Tag::factory()->create(['slug' => 'civic-news']);
    $article->tags()->attach($tag->getKey());
    $division = Division::query()->create([
        'name' => 'ঢাকা',
        'name_en' => 'Dhaka',
        'slug' => 'dhaka',
    ]);
    $district = District::query()->create([
        'division_id' => $division->getKey(),
        'name' => 'ঢাকা জেলা',
        'name_en' => 'Dhaka District',
        'slug' => 'dhaka-district',
    ]);
    ArticleLocation::query()->create([
        'article_id' => $article->getKey(),
        'division_id' => $division->getKey(),
        'district_id' => $district->getKey(),
        'upazila_id' => null,
    ]);
    $contributor = Contributor::factory()->create(['slug' => 'reporter-one']);
    $article->authors()->attach($contributor->getKey(), ['author_order' => 1]);
    $secondContributor = Contributor::factory()->create(['slug' => 'reporter-two']);
    $secondArticle = Article::factory()->create([
        'status' => ArticleStatus::Published,
        'published_at' => now()->subMinute(),
    ]);
    $secondArticle->authors()->attach($secondContributor->getKey(), ['author_order' => 1]);
    $noBylineArticle = Article::factory()->create([
        'status' => ArticleStatus::Published,
        'published_at' => now()->subMinutes(2),
    ]);

    $this->get(route('public.latest'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('articles.data.0.author.slug', $contributor->slug)
            ->where('articles.data.1.author.slug', $secondContributor->slug)
            ->where('articles.data.2.id', $noBylineArticle->getKey())
            ->where('articles.data.2.author', null));

    foreach ([
        route('public.latest'),
        route('public.tags.show', ['slug' => $tag->slug]),
        route('public.divisions.show', ['slug' => $division->slug]),
        route('public.districts.show', ['slug' => $district->slug]),
        route('public.contributors.show', ['slug' => $contributor->slug]),
    ] as $url) {
        $this->get($url)
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('public/listing')
                ->where('articles.data.0.id', $article->getKey()));
    }
});

it('serves cached public listings when cached objects are not allowed to unserialize', function (): void {
    $this->app['cache']->setDefaultDriver('database');
    $this->app['cache']->forgetDriver('database');
    config(['cache.serializable_classes' => false]);
    Cache::flush();

    $category = Category::factory()->create(['slug' => 'cached-category']);
    $article = Article::factory()->create([
        'category_id' => $category->getKey(),
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);

    $assertListing = function (string $url) use ($article): void {
        $this->get($url)
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('public/listing')
                ->where('articles.data.0.id', $article->getKey())
                ->where('articles.current_page', 1));
    };

    foreach ([
        route('public.latest'),
        route('public.categories.show', ['slug' => $category->slug]),
    ] as $url) {
        $assertListing($url);
        $assertListing($url);
    }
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
