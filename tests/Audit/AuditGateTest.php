<?php

use Tests\TestCase;

uses(TestCase::class);

it('reports its audit gate state', function (): void {
    $gatedSuites = collect(glob(base_path('tests/Audit/*.php')))
        ->reject(static fn (string $file): bool => basename($file) === 'AuditGateTest.php')
        ->filter(static fn (string $file): bool => str_contains(
            (string) file_get_contents($file),
            'RUN_AUDIT_TESTS',
        ))
        ->map(static fn (string $file): string => basename($file))
        ->sort()
        ->values()
        ->all();

    expect($gatedSuites)->toBe([
        'AnalyticsScaleAuditTest.php',
        'PerformanceAuditTest.php',
    ]);

    foreach (glob(base_path('tests/Feature/Audit/*.php')) as $file) {
        expect((string) file_get_contents($file))->not->toContain('RUN_AUDIT_TESTS');
    }
});
