<?php

use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Enums\StaffRole;
use App\Domains\Identity\Models\User;
use App\Domains\Media\Models\Media;
use App\Domains\Readers\Models\Reader;
use Database\Seeders\CategorySeeder;
use Database\Seeders\HomepageSectionSeeder;
use Database\Seeders\SampleContentSeeder;
use Database\Seeders\SiteSettingSeeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;

beforeEach(function (): void {
    Storage::fake('media');
    $this->seed([CategorySeeder::class, HomepageSectionSeeder::class, SiteSettingSeeder::class]);
});

function sampleContentOwner(): User
{
    $owner = User::factory()->create();
    $owner->role = StaffRole::SuperAdmin;
    $owner->save();

    return $owner;
}

function robotsRules(): string
{
    return (string) DB::table('site_settings')->where('setting_key', 'robots.rules')->value('setting_value');
}

it('refuses to add sample content before the super admin exists', function (): void {
    expect(fn () => $this->seed(SampleContentSeeder::class))
        ->toThrow(RuntimeException::class, 'Create the super admin first');

    expect(Article::query()->count())->toBe(0);
});

it('refuses to add sample content to a site that already has articles', function (): void {
    sampleContentOwner();
    Article::factory()->create();

    expect(fn () => $this->seed(SampleContentSeeder::class))
        ->toThrow(RuntimeException::class, 'already has articles');

    expect(DB::table('site_settings')->where('setting_key', SampleContentSeeder::MANIFEST_KEY)->exists())->toBeFalse();
});

it('installs a complete sample news site and removes it again without a trace', function (): void {
    sampleContentOwner();
    $robotsBefore = robotsRules();
    $tables = ['articles', 'media', 'contributors', 'tags', 'categories', 'readers', 'comments', 'bookmarks', 'galleries',
        'gallery_items', 'external_videos', 'ad_campaigns', 'advertisements', 'ad_placements', 'notice_strips',
        'breaking_news', 'homepage_items', 'newsletter_subscribers', 'article_views', 'article_view_daily', 'corrections'];
    $countsBefore = array_map(static fn (string $table): int => DB::table($table)->count(), $tables);

    $this->seed(SampleContentSeeder::class);

    // The content: 500 articles in every state, each fully linked.
    expect(Article::query()->count())->toBe(500)
        ->and(Article::query()->where('status', 'published')->count())->toBeGreaterThan(450)
        ->and(Article::query()->where('status', 'scheduled')->count())->toBeGreaterThan(0)
        ->and(Article::query()->where('status', 'archived')->count())->toBeGreaterThan(0)
        ->and(DB::table('article_tags')->count())->toBeGreaterThanOrEqual(1500)
        ->and(DB::table('article_authors')->count())->toBeGreaterThanOrEqual(500)
        ->and(DB::table('breaking_news')->count())->toBe(6)
        ->and(DB::table('galleries')->count())->toBe(8)
        ->and(DB::table('ad_placements')->count())->toBe(count(config('ads.placements')))
        ->and(DB::table('comments')->where('status', 'pending')->exists())->toBeTrue()
        ->and(Article::query()->whereRaw('char_length(title) > 120')->exists())->toBeFalse()
        ->and(Media::query()->count())->toBeGreaterThan(140);

    // Real picture files exist, with their smaller versions.
    $first = Media::query()->where('media_type', 'image')->firstOrFail();
    expect(Storage::disk('media')->exists($first->storage_path))->toBeTrue()
        ->and(Storage::disk('media')->allFiles(SampleContentSeeder::MEDIA_DIRECTORY))->not->toBeEmpty();

    // Nothing here can be signed in to, and search engines are told to stay away.
    expect(Hash::check('password', (string) Reader::query()->firstOrFail()->password_hash))->toBeFalse()
        ->and(json_decode(robotsRules(), true))->toContain('Disallow: /');

    // The public site renders with it.
    $article = Article::query()->where('status', 'published')->firstOrFail();
    $this->get('/')->assertOk();
    $this->get('/latest')->assertOk();
    $this->get('/category/politics')->assertOk();
    $this->get("/news/{$article->getKey()}/{$article->slug}")->assertOk();
    $this->get('/search?q='.rawurlencode('নদীপুর'))->assertOk();

    // A second install is refused, and removing leaves the database exactly as it was.
    expect(fn () => $this->seed(SampleContentSeeder::class))->toThrow(RuntimeException::class, 'already installed');

    $this->artisan('sample-content:remove', ['--force' => true])->assertExitCode(0);

    expect(array_map(static fn (string $table): int => DB::table($table)->count(), $tables))->toBe($countsBefore)
        ->and(Storage::disk('media')->allFiles(SampleContentSeeder::MEDIA_DIRECTORY))->toBeEmpty()
        ->and(robotsRules())->toBe($robotsBefore)
        ->and(DB::table('site_settings')->where('setting_key', SampleContentSeeder::MANIFEST_KEY)->exists())->toBeFalse();

    $this->artisan('sample-content:remove', ['--force' => true])
        ->expectsOutputToContain('No sample content is installed')
        ->assertExitCode(0);
});
