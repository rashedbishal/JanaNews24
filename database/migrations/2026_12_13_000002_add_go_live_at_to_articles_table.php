<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('articles', function (Blueprint $table): void {
            $table->dateTime('go_live_at')->nullable()->after('published_at');
            $table->index(['status', 'go_live_at']);
        });

        DB::table('articles')
            ->where('status', 'published')
            ->update(['go_live_at' => DB::raw('COALESCE(published_at, created_at)')]);

        DB::table('articles')
            ->where('articles.status', 'scheduled')
            ->update([
                'go_live_at' => DB::raw('COALESCE(scheduled_at, published_at, created_at)'),
            ]);
    }

    public function down(): void
    {
        Schema::table('articles', function (Blueprint $table): void {
            $table->dropIndex(['status', 'go_live_at']);
            $table->dropColumn('go_live_at');
        });
    }
};
