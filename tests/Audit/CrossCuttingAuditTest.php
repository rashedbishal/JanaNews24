<?php

use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Enums\AdminPermission;
use App\Domains\Identity\Models\User;
use App\Domains\Taxonomy\Models\Category;
use Database\Seeders\SiteSettingSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

uses(TestCase::class, RefreshDatabase::class);

function auditFormRequestFiles(): array
{
    $files = [];
    foreach ([app_path('Domains'), app_path('Http/Requests')] as $root) {
        $iterator = new RecursiveIteratorIterator(
            new RecursiveDirectoryIterator($root, RecursiveDirectoryIterator::SKIP_DOTS),
        );

        foreach ($iterator as $file) {
            if ($file->isFile() && str_ends_with($file->getFilename(), 'Request.php')) {
                $files[] = $file->getPathname();
            }
        }
    }

    return $files;
}

it('keeps English and Bangla translation keys in parity', function (): void {
    if (! env('RUN_AUDIT_TESTS')) {
        $this->markTestSkipped('Chunk 57 audit tests are gated.');
    }

    $english = file_get_contents(resource_path('js/i18n/en.ts'));
    $bangla = file_get_contents(resource_path('js/i18n/bn.ts'));

    preg_match_all("/'([^']+)':/", (string) $english, $englishMatches);
    preg_match_all("/'([^']+)':/", (string) $bangla, $banglaMatches);

    expect(array_diff($englishMatches[1], $banglaMatches[1]))->toBe([])
        ->and(array_diff($banglaMatches[1], $englishMatches[1]))->toBe([]);
})->skip(fn (): bool => env('RUN_AUDIT_TESTS') !== '1');

it('keeps custom Form Request validation messages in both languages', function (): void {
    if (! env('RUN_AUDIT_TESTS')) {
        $this->markTestSkipped('Chunk 57 audit tests are gated.');
    }

    $hardcoded = [];

    foreach (auditFormRequestFiles() as $file) {
        $source = (string) file_get_contents($file);
        if (preg_match('/[\p{Bengali}]/u', $source) === 1) {
            $hardcoded[] = str_replace(base_path().'/', '', $file);
        }
    }

    expect($hardcoded)->toBe([]);
})->skip(fn (): bool => env('RUN_AUDIT_TESTS') !== '1');

it('checks article list and public latest query counts with 501 rows', function (): void {
    if (! env('RUN_AUDIT_TESTS')) {
        $this->markTestSkipped('Chunk 57 audit tests are gated.');
    }

    $staff = grantAdminPermissions(
        User::factory()->create(),
        AdminPermission::ArticlesView,
    );
    $category = Category::factory()->create();
    $author = User::factory()->create();

    for ($index = 0; $index < 501; $index++) {
        Article::factory()->create([
            'author_id' => $author->getKey(),
            'category_id' => $category->getKey(),
            'title' => "Audit article {$index}",
            'slug' => "audit-article-{$index}",
            'status' => 'published',
            'published_at' => now()->subMinutes($index),
        ]);
    }

    DB::flushQueryLog();
    DB::enableQueryLog();
    $this->actingAs($staff)
        ->get(route('admin.articles.index'))
        ->assertOk();
    $adminQueries = count(DB::getQueryLog());
    DB::disableQueryLog();

    DB::flushQueryLog();
    DB::enableQueryLog();
    $this->get(route('public.latest'))
        ->assertOk();
    $publicQueries = count(DB::getQueryLog());
    DB::disableQueryLog();

    $plan = DB::select(
        "EXPLAIN SELECT id FROM articles WHERE status = 'published' ORDER BY published_at DESC, id DESC LIMIT 20",
    );

    expect($adminQueries)->toBeLessThan(25)
        ->and($publicQueries)->toBeLessThan(20)
        ->and($plan)->not->toBe([]);
})->skip(fn (): bool => env('RUN_AUDIT_TESTS') !== '1');

it('checks removed article columns and retired 2FA columns are not referenced', function (): void {
    if (! env('RUN_AUDIT_TESTS')) {
        $this->markTestSkipped('Chunk 57 audit tests are gated.');
    }

    $source = '';
    foreach ([app_path(), resource_path('js')] as $root) {
        $iterator = new RecursiveIteratorIterator(
            new RecursiveDirectoryIterator($root, RecursiveDirectoryIterator::SKIP_DOTS),
        );

        foreach ($iterator as $file) {
            if ($file->isFile() && in_array($file->getExtension(), ['php', 'ts', 'tsx'], true)) {
                $source .= (string) file_get_contents($file->getPathname());
            }
        }
    }

    foreach (
        [
            'current_version_id',
            'pending_revision_id',
            'published_version_id',
            'assigned_editor_id',
            'approved_by',
            'review_deadline_at',
            'revision_id',
            'two_factor_secret',
            'two_factor_recovery_codes',
            'two_factor_confirmed_at',
        ] as $removedColumn
    ) {
        expect($source)->not->toContain($removedColumn);
    }
})->skip(fn (): bool => env('RUN_AUDIT_TESTS') !== '1');

it('runs the site settings seeder twice without duplicate rows', function (): void {
    if (! env('RUN_AUDIT_TESTS')) {
        $this->markTestSkipped('Chunk 57 audit tests are gated.');
    }

    $this->seed(SiteSettingSeeder::class);
    $this->seed(SiteSettingSeeder::class);

    expect(DB::table('site_settings')->count())
        ->toBe(count((new ReflectionClass(SiteSettingSeeder::class))->getConstant('SETTINGS')));
})->skip(fn (): bool => env('RUN_AUDIT_TESTS') !== '1');

it('keeps the scheduled command and queued-job registry complete', function (): void {
    if (! env('RUN_AUDIT_TESTS')) {
        $this->markTestSkipped('Chunk 57 audit tests are gated.');
    }

    $console = (string) file_get_contents(base_path('routes/console.php'));
    foreach (
        [
            'articles:publish-due',
            'comments:notify-moderators',
            'analytics:aggregate',
            'media:prune-uploads',
        ] as $command
    ) {
        expect($console)->toContain($command);
    }

    foreach (
        [
            'GenerateImageVariants',
            'RecordArticleView',
            'RefreshArticleSitemap',
        ] as $job
    ) {
        expect(
            collect(glob(app_path('Domains/*/Jobs/*.php')))
                ->map(static fn (string $file): string => basename($file, '.php'))
                ->contains($job),
        )->toBeTrue();
    }
})->skip(fn (): bool => env('RUN_AUDIT_TESTS') !== '1');
