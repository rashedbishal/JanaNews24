<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('article_categories', function (Blueprint $table) {
            $table->foreignId('article_id')->constrained('articles')->cascadeOnDelete();
            $table->foreignId('category_id')->constrained('categories')->restrictOnDelete();
            $table->boolean('is_primary')->default(false);
            $table->unsignedTinyInteger('primary_marker')->nullable()->storedAs('IF(is_primary, 1, NULL)');
            $table->dateTime('created_at')->useCurrent();

            $table->primary(['article_id', 'category_id']);
            $table->unique(['article_id', 'primary_marker']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('article_categories');
    }
};
