<?php

it('reports its audit gate state', function (): void {
    expect((string) env('RUN_AUDIT_TESTS'))->toBe('1');
})->skip(fn (): bool => env('RUN_AUDIT_TESTS') !== '1');
