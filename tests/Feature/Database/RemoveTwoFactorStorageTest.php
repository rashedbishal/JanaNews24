<?php

use Illuminate\Support\Facades\Schema;

it('removes legacy authentication columns and reader verification storage', function (): void {
    expect(Schema::hasColumn('users', 'two_factor_secret'))->toBeFalse()
        ->and(Schema::hasColumn('users', 'two_factor_recovery_codes'))->toBeFalse()
        ->and(Schema::hasColumn('users', 'two_factor_confirmed_at'))->toBeFalse()
        ->and(Schema::hasTable('reader_verification_codes'))->toBeFalse();
});
