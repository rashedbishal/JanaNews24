<?php

use App\Domains\BreakingNews\Models\BreakingNews;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Models\Article;
use App\Domains\Homepage\Models\HomepageItem;
use App\Domains\Homepage\Models\HomepageSection;
use App\Domains\Media\Enums\MediaType;
use App\Domains\Media\Models\Media;
use App\Domains\Taxonomy\Enums\CategoryKind;
use App\Domains\Taxonomy\Models\Category;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Cache;
use Inertia\Testing\AssertableInertia as Assert;

uses(RefreshDatabase::class);

it('builds ordered homepage sections with category pins, caps, and no repeated articles', function (): void {
    Cache::flush();
    $category = Category::factory()->create([
        'name' => 'রাজনীতি',
        'slug' => 'politics-home',
        'kind' => CategoryKind::Editorial,
    ]);
    $childCategory = Category::factory()->create([
        'parent_id' => $category->getKey(),
        'name' => 'জাতীয়',
        'slug' => 'national-home',
        'kind' => CategoryKind::Editorial,
    ]);
    $otherCategory = Category::factory()->create([
        'slug' => 'sports-home',
        'kind' => CategoryKind::Editorial,
    ]);

    $leadArticle = Article::factory()->create([
        'title' => 'Lead story',
        'category_id' => $category->getKey(),
        'status' => ArticleStatus::Published,
        'published_at' => now()->subMinutes(5),
    ]);
    $pinnedArticle = Article::factory()->create([
        'title' => 'Pinned story',
        'category_id' => $otherCategory->getKey(),
        'status' => ArticleStatus::Published,
        'published_at' => now()->subMinutes(4),
    ]);
    $newestInTree = Article::factory()->create([
        'title' => 'Newest child story',
        'category_id' => $childCategory->getKey(),
        'status' => ArticleStatus::Published,
        'published_at' => now()->subMinutes(2),
    ]);
    $olderInTree = Article::factory()->create([
        'title' => 'Older tree story',
        'category_id' => $category->getKey(),
        'status' => ArticleStatus::Published,
        'published_at' => now()->subMinutes(3),
    ]);
    $latestElsewhere = Article::factory()->create([
        'title' => 'Latest other story',
        'category_id' => $otherCategory->getKey(),
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);
    $secondLatestElsewhere = Article::factory()->create([
        'title' => 'Second latest other story',
        'category_id' => $otherCategory->getKey(),
        'status' => ArticleStatus::Published,
        'published_at' => now()->subSecond(),
    ]);

    $leadSection = HomepageSection::query()->create([
        'name' => 'প্রধান সংবাদ',
        'slug' => 'lead-test',
        'layout_type' => 'lead',
        'source_type' => 'manual',
        'display_order' => 1,
        'max_items' => 1,
        'is_active' => true,
    ]);
    $categorySection = HomepageSection::query()->create([
        'name' => 'রাজনীতি',
        'slug' => 'category-test',
        'layout_type' => 'category-block',
        'source_type' => 'category',
        'source_category_id' => $category->getKey(),
        'display_order' => 2,
        'max_items' => 3,
        'is_active' => true,
    ]);
    $latestSection = HomepageSection::query()->create([
        'name' => 'সর্বশেষ',
        'slug' => 'latest-test',
        'layout_type' => 'grid-4',
        'source_type' => 'latest',
        'display_order' => 3,
        'max_items' => 2,
        'is_active' => true,
    ]);

    HomepageItem::query()->create([
        'section_id' => $leadSection->getKey(),
        'article_id' => $leadArticle->getKey(),
        'display_order' => 0,
    ]);
    HomepageItem::query()->create([
        'section_id' => $categorySection->getKey(),
        'article_id' => $leadArticle->getKey(),
        'display_order' => 0,
    ]);
    HomepageItem::query()->create([
        'section_id' => $categorySection->getKey(),
        'article_id' => $pinnedArticle->getKey(),
        'display_order' => 1,
    ]);

    $this->get(route('public.home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/home')
            ->has('sections', 3)
            ->where('sections.0.items.0.id', $leadArticle->getKey())
            ->has('sections.1.items', 3)
            ->where('sections.1.items.0.id', $pinnedArticle->getKey())
            ->where('sections.1.items.1.id', $newestInTree->getKey())
            ->where('sections.1.items.2.id', $olderInTree->getKey())
            ->where('sections.2.items.0.id', $latestElsewhere->getKey())
            ->where('sections.2.items.1.id', $secondLatestElsewhere->getKey())
            ->has('sections.2.items', 2));
});

it('shows scheduled homepage placements only within their start and end window', function (): void {
    Cache::flush();
    $article = Article::factory()->create([
        'title' => 'Windowed homepage story',
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);
    $section = HomepageSection::query()->create([
        'name' => 'সময় নির্ধারিত',
        'slug' => 'windowed-test',
        'layout_type' => 'list',
        'source_type' => 'manual',
        'display_order' => 1,
        'max_items' => 3,
        'is_active' => true,
    ]);
    $startsAt = now()->addMinute();
    $endsAt = $startsAt->addMinute();
    HomepageItem::query()->create([
        'section_id' => $section->getKey(),
        'article_id' => $article->getKey(),
        'display_order' => 0,
        'starts_at' => $startsAt,
        'ends_at' => $endsAt,
    ]);

    Cache::flush();
    $this->get(route('public.home'))
        ->assertInertia(fn (Assert $page) => $page->has('sections.0.items', 0));

    $this->travelTo($startsAt->addSecond());
    Cache::flush();
    $this->get(route('public.home'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('sections.0.items.0.id', $article->getKey()));

    $this->travelTo($endsAt->addSecond());
    Cache::flush();
    $this->get(route('public.home'))
        ->assertInertia(fn (Assert $page) => $page->has('sections.0.items', 0));
});

it('prioritizes the featured manual placement and exposes it only when included in the section', function (): void {
    Cache::flush();
    $ordinary = Article::factory()->create([
        'title' => 'Ordinary homepage story',
        'status' => ArticleStatus::Published,
        'published_at' => now()->subMinute(),
    ]);
    $featured = Article::factory()->create([
        'title' => 'Featured homepage story',
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);
    $section = HomepageSection::query()->create([
        'name' => 'বিশেষ সংবাদ',
        'slug' => 'featured-priority-test',
        'layout_type' => 'lead',
        'source_type' => 'manual',
        'display_order' => 1,
        'max_items' => 1,
        'is_active' => true,
    ]);
    HomepageItem::query()->create([
        'section_id' => $section->getKey(),
        'article_id' => $ordinary->getKey(),
        'display_order' => 1,
    ]);
    HomepageItem::query()->create([
        'section_id' => $section->getKey(),
        'article_id' => $featured->getKey(),
        'display_order' => 2,
        'is_featured' => true,
    ]);

    $this->get(route('public.home'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('sections.0.featured_article_id', $featured->getKey())
            ->has('sections.0.items', 1)
            ->where('sections.0.items.0.id', $featured->getKey()));
});

it('keeps empty sections safe and filters placements by article state, window, duplicates and item limits', function (): void {
    Cache::flush();
    $emptySection = HomepageSection::query()->create([
        'name' => 'Empty section',
        'slug' => 'empty-section-test',
        'layout_type' => 'list',
        'source_type' => 'manual',
        'display_order' => 1,
        'max_items' => 2,
        'is_active' => true,
    ]);
    $manualSection = HomepageSection::query()->create([
        'name' => 'Manual section',
        'slug' => 'manual-section-test',
        'layout_type' => 'list',
        'source_type' => 'manual',
        'display_order' => 2,
        'max_items' => 2,
        'is_active' => true,
    ]);
    $latestSection = HomepageSection::query()->create([
        'name' => 'Latest section',
        'slug' => 'latest-section-test',
        'layout_type' => 'grid-4',
        'source_type' => 'latest',
        'display_order' => 3,
        'max_items' => 2,
        'is_active' => true,
    ]);
    $longTitle = str_repeat('দীর্ঘ শিরোনাম ', 30);
    $noImage = Article::factory()->create([
        'title' => $longTitle,
        'status' => ArticleStatus::Published,
        'published_at' => now()->subMinutes(5),
        'featured_media_id' => null,
    ]);
    $missingImage = Media::factory()->create([
        'media_type' => MediaType::Image,
        'storage_path' => 'missing/homepage-image.webp',
        'disk' => 'public',
    ]);
    $withMissingFile = Article::factory()->create([
        'title' => 'Image path is missing',
        'status' => ArticleStatus::Published,
        'published_at' => now()->subMinutes(4),
        'featured_media_id' => $missingImage->getKey(),
    ]);
    $manualOverflow = Article::factory()->create([
        'title' => 'Manual overflow',
        'status' => ArticleStatus::Published,
        'published_at' => now()->subMinutes(3),
    ]);
    $archived = Article::factory()->create(['status' => ArticleStatus::Archived]);
    $deleted = Article::factory()->create(['status' => ArticleStatus::Archived]);
    $deleted->delete();
    $notStarted = Article::factory()->create([
        'status' => ArticleStatus::Published,
        'published_at' => now()->subMinute(),
    ]);
    $expired = Article::factory()->create([
        'status' => ArticleStatus::Published,
        'published_at' => now()->subMinute(),
    ]);
    $latestOne = Article::factory()->create([
        'title' => 'Latest one',
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);
    $latestTwo = Article::factory()->create([
        'title' => 'Latest two',
        'status' => ArticleStatus::Published,
        'published_at' => now()->subSecond(),
    ]);

    foreach ([
        [$noImage, null, null],
        [$withMissingFile, null, null],
        [$manualOverflow, null, null],
        [$archived, null, null],
        [$deleted, null, null],
        [$notStarted, now()->addMinute(), null],
        [$expired, null, now()->subMinute()],
    ] as [$article, $startsAt, $endsAt]) {
        HomepageItem::query()->create([
            'section_id' => $manualSection->getKey(),
            'article_id' => $article->getKey(),
            'display_order' => HomepageItem::query()
                ->where('section_id', $manualSection->getKey())->count() + 1,
            'starts_at' => $startsAt,
            'ends_at' => $endsAt,
        ]);
    }

    $this->get(route('public.home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/home')
            ->has('sections', 3)
            ->where('sections.0.id', $emptySection->getKey())
            ->has('sections.0.items', 0)
            ->has('sections.1.items', 2)
            ->where('sections.1.items.0.id', $noImage->getKey())
            ->where('sections.1.items.1.id', $withMissingFile->getKey())
            ->where('sections.1.items.0.title', $longTitle)
            ->where('sections.1.items.0.featured_image', null)
            ->where('sections.1.items.1.featured_image.url', $missingImage->url)
            ->has('sections.2.items', 2)
            ->where('sections.2.items.0.id', $latestOne->getKey())
            ->where('sections.2.items.1.id', $latestTwo->getKey())
            ->missing('sections.2.items.2'));
    expect($manualOverflow->getKey())->not->toBe($latestOne->getKey());
});

it('renders the public home page with no configured sections', function (): void {
    Cache::flush();

    $this->get(route('public.home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/home')
            ->has('sections', 0));
});

it('shares ordered live breaking news across public pages and lists it at a 30-second cache age', function (): void {
    Cache::flush();
    $first = Article::factory()->create([
        'title' => 'Original first headline',
        'slug' => 'first-breaking-story',
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);
    $second = Article::factory()->create([
        'title' => 'Fallback second headline',
        'slug' => 'second-breaking-story',
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);
    $expired = Article::factory()->create([
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);
    $archived = Article::factory()->create([
        'status' => ArticleStatus::Archived,
    ]);
    $notStarted = Article::factory()->create([
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);

    BreakingNews::query()->create([
        'article_id' => $first->getKey(),
        'headline_override' => 'Override first headline',
        'display_order' => 0,
        'is_active' => true,
    ]);
    BreakingNews::query()->create([
        'article_id' => $second->getKey(),
        'display_order' => 1,
        'is_active' => true,
    ]);
    BreakingNews::query()->create([
        'article_id' => $expired->getKey(),
        'display_order' => 2,
        'ends_at' => now()->subSecond(),
        'is_active' => true,
    ]);
    BreakingNews::query()->create([
        'article_id' => $archived->getKey(),
        'display_order' => 3,
        'is_active' => true,
    ]);
    BreakingNews::query()->create([
        'article_id' => $notStarted->getKey(),
        'display_order' => 4,
        'starts_at' => now()->addMinute(),
        'is_active' => true,
    ]);

    $this->get(route('public.breaking'))
        ->assertOk()
        ->assertHeader('Cache-Control', 'max-age=30, public')
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/breaking')
            ->has('items', 2)
            ->where('items.0.headline', 'Override first headline')
            ->where('items.0.href', route('public.articles.show', [
                'id' => $first->getKey(),
                'slug' => $first->slug,
            ], false))
            ->where('items.1.headline', 'Fallback second headline')
            ->where('breakingNews.0.headline', 'Override first headline'));

    $this->get(route('public.latest'))
        ->assertInertia(fn (Assert $page) => $page
            ->where('breakingNews.1.headline', 'Fallback second headline'));
});
