<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('galleries', function (Blueprint $table) {
            $table->unique('slug');
        });

        Schema::table('gallery_items', function (Blueprint $table) {
            $table->unique(['gallery_id', 'media_id']);
        });
    }

    public function down(): void
    {
        Schema::table('gallery_items', function (Blueprint $table) {
            $table->dropUnique(['gallery_id', 'media_id']);
        });

        Schema::table('galleries', function (Blueprint $table) {
            $table->dropUnique(['slug']);
        });
    }
};
