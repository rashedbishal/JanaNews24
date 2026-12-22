<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (! Schema::hasTable('newsletter_subscribers')) {
            return;
        }

        if (! Schema::hasColumn('newsletter_subscribers', 'confirmation_expires_at')) {
            Schema::table('newsletter_subscribers', function (Blueprint $table): void {
                $table->dateTime('confirmation_expires_at')->nullable()->index();
            });
        }

        DB::table('newsletter_subscribers')
            ->whereNull('confirmed_at')
            ->whereNotNull('confirmation_token')
            ->whereNull('confirmation_expires_at')
            ->update([
                'confirmation_expires_at' => now()->addDays(
                    (int) config('newsletter.confirmation_ttl_days', 7),
                ),
            ]);
    }

    public function down(): void
    {
        if (Schema::hasColumn('newsletter_subscribers', 'confirmation_expires_at')) {
            Schema::table('newsletter_subscribers', function (Blueprint $table): void {
                $table->dropColumn('confirmation_expires_at');
            });
        }
    }
};
