<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('article_views', function (Blueprint $table): void {
            $table->index(
                ['viewed_at', 'device_type'],
                'article_views_viewed_at_device_type_index',
            );
            $table->index(
                ['viewed_at', 'referrer_domain'],
                'article_views_viewed_at_referrer_domain_index',
            );
        });
    }

    public function down(): void
    {
        Schema::table('article_views', function (Blueprint $table): void {
            $table->dropIndex('article_views_viewed_at_device_type_index');
            $table->dropIndex('article_views_viewed_at_referrer_domain_index');
        });
    }
};
