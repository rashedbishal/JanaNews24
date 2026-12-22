<?php

use Database\Seeders\SiteSettingSeeder;
use Illuminate\Support\Facades\DB;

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
    $english = file_get_contents(resource_path('js/i18n/en.ts'));
    $bangla = file_get_contents(resource_path('js/i18n/bn.ts'));

    preg_match_all("/'([^']+)':/", (string) $english, $englishMatches);
    preg_match_all("/'([^']+)':/", (string) $bangla, $banglaMatches);

    expect(array_diff($englishMatches[1], $banglaMatches[1]))->toBe([])
        ->and(array_diff($banglaMatches[1], $englishMatches[1]))->toBe([]);
});

it('keeps Form Request validation messages out of request classes', function (): void {
    $hardcoded = [];

    foreach (auditFormRequestFiles() as $file) {
        $source = (string) file_get_contents($file);
        if (preg_match('/[\p{Bengali}]/u', $source) === 1) {
            $hardcoded[] = str_replace(base_path().'/', '', $file);
        }
    }

    expect($hardcoded)->toBe([]);
});

it('does not reference removed article or retired two-factor columns', function (): void {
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
});

it('runs the site settings seeder twice without duplicate rows', function (): void {
    $this->seed(SiteSettingSeeder::class);
    $this->seed(SiteSettingSeeder::class);

    expect(DB::table('site_settings')->count())
        ->toBe(count((new ReflectionClass(SiteSettingSeeder::class))->getConstant('SETTINGS')));
});

it('keeps the scheduled command and queued-job registry complete', function (): void {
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
});
