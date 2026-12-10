<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('article_authors', function (Blueprint $table) {
            $table->foreignId('article_id')->constrained('articles')->cascadeOnDelete();
            $table->foreignId('contributor_id')->constrained('contributors')->restrictOnDelete();
            $table->unsignedTinyInteger('author_order')->default(1);
            $table->string('contribution', 100)->nullable();

            $table->primary(['article_id', 'contributor_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('article_authors');
    }
};
