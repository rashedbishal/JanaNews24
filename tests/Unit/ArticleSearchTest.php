<?php

use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Services\RelatedArticles;
use App\Domains\Taxonomy\Enums\CategoryKind;
use App\Domains\Taxonomy\Models\Category;
use App\Domains\Taxonomy\Models\Tag;
use Illuminate\Database\MySqlConnection;
use Illuminate\Foundation\Testing\DatabaseMigrations;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

uses(TestCase::class, DatabaseMigrations::class);

/**
 * The site searches with a MySQL ngram index, or with LIKE matching on MariaDB
 * (which has no ngram parser). Each search test runs against both engines.
 */
function useSearchEngine(string $engine): void
{
    $connection = DB::connection();
    $isMariaDb = $connection instanceof MySqlConnection && $connection->isMaria();

    if ($engine === 'fulltext' && $isMariaDb) {
        test()->markTestSkipped('MariaDB has no ngram full-text parser.');
    }

    config(['search.articles' => $engine]);
}

beforeEach(function (): void {
    Cache::flush();
});

it('finds the expected hits across thirty Bangla fixture sentences and strips boolean syntax', function (string $engine): void {
    useSearchEngine($engine);
    Cache::flush();
    $fixtures = require base_path('tests/Fixtures/bangla-search-sentences.php');
    $expectedIds = [];
    $index = 0;

    foreach ($fixtures as $fixture) {
        foreach ($fixture['sentences'] as $sentence) {
            $index++;
            $article = Article::factory()->create([
                'title' => 'বাংলা সংবাদ '.$index,
                'summary' => 'প্রকাশিত সংবাদ প্রতিবেদন।',
                'body_plain_text' => $sentence,
                'status' => ArticleStatus::Published,
                'published_at' => now()->subMinutes($index),
            ]);
            $expectedIds[$fixture['query']][] = (int) $article->getKey();
        }
    }

    Article::factory()->create([
        'title' => 'অপ্রকাশিত সংবাদ',
        'body_plain_text' => $fixtures[0]['sentences'][0],
        'status' => ArticleStatus::Archived,
    ]);

    expect($index)->toBe(30);

    foreach ($expectedIds as $query => $ids) {
        $response = $this->get(route('public.search', ['q' => $query]));

        $response->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('public/search')
                ->where('query', $query)
                ->where('highlight_terms', [$query])
                ->where('articles.total', static function (int $total) use ($query): bool {
                    if ($total !== 3) {
                        throw new RuntimeException("Unexpected result count {$total} for query [{$query}].");
                    }

                    return true;
                })
                ->where('articles.data', static function (Collection $data) use ($ids): bool {
                    $actualIds = $data->pluck('id')->map(static fn (int|string $id): int => (int) $id)
                        ->sort()
                        ->values()
                        ->all();
                    $expectedIds = array_map('intval', $ids);
                    sort($expectedIds);

                    return $actualIds === $expectedIds;
                }));
    }

    $this->get(route('public.search', ['q' => '+OR "ঘূর্ণিঝড়" -NOT']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('highlight_terms', ['ঘূর্ণিঝড়'])
            ->where('articles.total', 3));
})->with(['fulltext', 'like']);

it('falls back to title matching for one-character Bangla queries', function (string $engine): void {
    useSearchEngine($engine);
    Article::factory()->create([
        'title' => 'ঢাকায় নতুন সড়ক পরিকল্পনা',
        'body_plain_text' => 'পরিকল্পনা নিয়ে আলোচনা হয়েছে।',
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);
    Article::factory()->create([
        'title' => 'শহরের পরিবহন',
        'body_plain_text' => 'ঢাকায় যান চলাচল স্বাভাবিক রয়েছে।',
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);

    $this->get(route('public.search', ['q' => 'ঢ']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('articles.total', 1)
            ->where('articles.data.0.title', 'ঢাকায় নতুন সড়ক পরিকল্পনা'));
})->with(['fulltext', 'like']);

it('ranks a backdated highly relevant result above a newer weakly relevant result', function (string $engine): void {
    useSearchEngine($engine);
    $highlyRelevant = Article::factory()->create([
        'title' => 'ঢাকা সেতু ঢাকা সেতু প্রকল্প',
        'summary' => 'ঢাকা সেতু নির্মাণে অগ্রগতি।',
        'body_plain_text' => 'ঢাকা সেতু প্রকল্পে ঢাকা সেতুর কাজ চলছে।',
        'status' => ArticleStatus::Published,
        'published_at' => now()->subDays(30),
    ]);
    $newerWeaklyRelevant = Article::factory()->create([
        'title' => 'ঢাকা সেতু',
        'summary' => 'নতুন অবকাঠামো প্রকল্প।',
        'body_plain_text' => 'নতুন প্রকল্পের কাজ শুরু হয়েছে।',
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);

    $this->get(route('public.search', ['q' => 'ঢাকা সেতু']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('articles.data.0.id', $highlyRelevant->getKey())
            ->where('articles.data.1.id', $newerWeaklyRelevant->getKey()));
})->with(['fulltext', 'like']);

it('applies editorial category and Dhaka-local date filters to search results', function (string $engine): void {
    useSearchEngine($engine);
    $category = Category::factory()->create([
        'name' => 'নগর',
        'slug' => 'search-city',
        'kind' => CategoryKind::Editorial,
        'is_active' => true,
    ]);
    $included = Article::factory()->create([
        'category_id' => $category->getKey(),
        'title' => 'নদীর ওপর নতুন সেতু',
        'body_plain_text' => 'সেতু নির্মাণের কাজ শুরু হয়েছে।',
        'status' => ArticleStatus::Published,
        'published_at' => now('UTC')->subHours(2),
    ]);
    Article::factory()->create([
        'title' => 'অন্য এলাকার সেতু',
        'body_plain_text' => 'সেতু নির্মাণ নিয়ে সভা হয়েছে।',
        'status' => ArticleStatus::Published,
        'published_at' => now('UTC')->subHours(2),
    ]);
    Article::factory()->create([
        'category_id' => $category->getKey(),
        'title' => 'পুরোনো সেতু প্রতিবেদন',
        'body_plain_text' => 'সেতু মেরামতের কাজ শেষ হয়েছে।',
        'status' => ArticleStatus::Published,
        'published_at' => now('UTC')->subDays(3),
    ]);

    $todayInDhaka = now('Asia/Dhaka')->toDateString();

    $this->get(route('public.search', [
        'q' => 'সেতু',
        'category' => $category->slug,
        'from' => $todayInDhaka,
        'to' => $todayInDhaka,
    ]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('filters.category', $category->slug)
            ->where('articles.total', 1)
            ->where('articles.data.0.id', $included->getKey()));
})->with(['fulltext', 'like']);

it('pins published related-link targets first and excludes unpublished and unrelated articles', function (): void {
    Cache::flush();
    $primaryCategory = Category::factory()->create();
    $otherCategory = Category::factory()->create();
    $firstTag = Tag::factory()->create();
    $secondTag = Tag::factory()->create();

    $pinned = Article::factory()->create([
        'category_id' => $otherCategory->getKey(),
        'status' => ArticleStatus::Published,
        'published_at' => now()->subDays(45),
    ]);
    $unpublishedPinned = Article::factory()->create([
        'status' => ArticleStatus::Archived,
    ]);
    $source = Article::factory()->create([
        'category_id' => $primaryCategory->getKey(),
        'status' => ArticleStatus::Published,
        'published_at' => now(),
        'body' => [
            'type' => 'doc',
            'content' => [[
                'type' => 'paragraph',
                'content' => [
                    [
                        'type' => 'relatedLink',
                        'attrs' => ['articleId' => $pinned->getKey(), 'title' => $pinned->title],
                    ],
                    [
                        'type' => 'relatedLink',
                        'attrs' => ['articleId' => $unpublishedPinned->getKey(), 'title' => $unpublishedPinned->title],
                    ],
                ],
            ]],
        ],
    ]);
    $source->tags()->attach([$firstTag->getKey(), $secondTag->getKey()]);

    $recentTagMatch = Article::factory()->create([
        'category_id' => $otherCategory->getKey(),
        'status' => ArticleStatus::Published,
        'published_at' => now()->subDays(2),
    ]);
    $recentTagMatch->tags()->attach([$firstTag->getKey(), $secondTag->getKey()]);
    $recentCategoryMatch = Article::factory()->create([
        'category_id' => $primaryCategory->getKey(),
        'status' => ArticleStatus::Published,
        'published_at' => now()->subDay(),
    ]);
    $olderTagMatch = Article::factory()->create([
        'category_id' => $otherCategory->getKey(),
        'status' => ArticleStatus::Published,
        'published_at' => now()->subDays(40),
    ]);
    $olderTagMatch->tags()->attach([$firstTag->getKey(), $secondTag->getKey()]);
    Article::factory()->create([
        'category_id' => $otherCategory->getKey(),
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);

    $related = app(RelatedArticles::class)->for($source);
    $relatedIds = $related->modelKeys();

    expect($relatedIds)->toHaveCount(4)
        ->and((int) $relatedIds[0])->toBe((int) $pinned->getKey())
        ->and((int) $relatedIds[1])->toBe((int) $recentTagMatch->getKey())
        ->and((int) $relatedIds[2])->toBe((int) $recentCategoryMatch->getKey())
        ->and((int) $relatedIds[3])->toBe((int) $olderTagMatch->getKey())
        ->and($relatedIds)->not->toContain($source->getKey())
        ->and($relatedIds)->not->toContain($unpublishedPinned->getKey());

    $this->get(route('public.articles.show', [
        'id' => $source->getKey(),
        'slug' => $source->slug,
    ]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('related_articles.0.id', $pinned->getKey())
            ->where('related_articles.1.id', $recentTagMatch->getKey()));
});

it('limits related articles to six public stories', function (): void {
    $category = Category::factory()->create();
    $source = Article::factory()->create([
        'category_id' => $category->getKey(),
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);

    Article::factory()->count(8)->create([
        'category_id' => $category->getKey(),
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);
    Article::factory()->create([
        'category_id' => $category->getKey(),
        'status' => ArticleStatus::Archived,
    ]);

    $related = app(RelatedArticles::class)->for($source);
    $relatedIds = $related->modelKeys();
    $publicIds = Article::query()
        ->publicVisible()
        ->whereIn('id', $relatedIds)
        ->pluck('id')
        ->map(static fn (int|string $id): int => (int) $id)
        ->all();

    expect($related)->toHaveCount(6)
        ->and($publicIds)->toEqualCanonicalizing(
            array_map(static fn (int|string $id): int => (int) $id, $relatedIds),
        );
});
