<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $columns = array_values(array_filter([
            'two_factor_secret',
            'two_factor_recovery_codes',
            'two_factor_confirmed_at',
        ], static fn (string $column): bool => Schema::hasColumn('users', $column)));

        if ($columns !== []) {
            Schema::table('users', function (Blueprint $table) use ($columns): void {
                $table->dropColumn($columns);
            });
        }

        Schema::dropIfExists('reader_verification_codes');

        if (Schema::hasTable('site_settings')) {
            DB::table('site_settings')
                ->whereIn('setting_key', [
                    'security.staff_login_2fa',
                    'security.reader_registration_2fa',
                    'security.reader_login_2fa',
                    'security.otp_expiry_minutes',
                    'security.otp_max_attempts',
                    'security.otp_resend_seconds',
                ])
                ->delete();
        }
    }

    public function down(): void
    {
        // The rollback recreates structure only; removed data is not restored.
        if (! Schema::hasColumn('users', 'two_factor_secret')) {
            Schema::table('users', function (Blueprint $table): void {
                $table->text('two_factor_secret')->nullable();
            });
        }

        if (! Schema::hasColumn('users', 'two_factor_recovery_codes')) {
            Schema::table('users', function (Blueprint $table): void {
                $table->text('two_factor_recovery_codes')->nullable();
            });
        }

        if (! Schema::hasColumn('users', 'two_factor_confirmed_at')) {
            Schema::table('users', function (Blueprint $table): void {
                $table->timestamp('two_factor_confirmed_at')->nullable();
            });
        }

        if (! Schema::hasTable('reader_verification_codes')) {
            Schema::create('reader_verification_codes', function (Blueprint $table): void {
                $table->id();
                $table->foreignId('reader_id')->constrained('readers')->cascadeOnDelete();
                $table->string('purpose', 20);
                $table->string('code_hash', 255);
                $table->dateTime('expires_at');
                $table->unsignedTinyInteger('attempts')->default(0);
                $table->dateTime('consumed_at')->nullable();
                $table->dateTime('last_sent_at');
                $table->char('ip_hash', 64)->nullable();
                $table->timestamps();

                $table->index(['reader_id', 'purpose', 'consumed_at']);
            });
        }
    }
};
