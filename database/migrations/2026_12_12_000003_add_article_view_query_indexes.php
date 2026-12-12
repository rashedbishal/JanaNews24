<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('article_views', function (Blueprint $table) {
            $table->index('viewed_at', 'article_views_viewed_at_index');
            $table->index(
                ['article_id', 'visitor_hash', 'viewed_at'],
                'article_views_visitor_dedupe_index',
            );
        });
    }

    public function down(): void
    {
        Schema::table('article_views', function (Blueprint $table) {
            $table->dropIndex('article_views_viewed_at_index');
            $table->dropIndex('article_views_visitor_dedupe_index');
        });
    }
};
