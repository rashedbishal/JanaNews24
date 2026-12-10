<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('article_revisions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('article_id')->constrained('articles')->restrictOnDelete();
            $table->unsignedInteger('version_number');
            $table->foreignId('based_on_revision_id')->nullable()->constrained('article_revisions')->nullOnDelete();
            $table->string('status', 20)->default('draft');
            $table->string('change_type', 20)->default('initial');
            $table->boolean('auto_flagged_material')->default(false);
            $table->json('flag_reasons')->nullable();
            $table->foreignId('classified_by')->nullable()->constrained('users')->nullOnDelete();
            $table->dateTime('classified_at')->nullable();
            $table->text('classification_remarks')->nullable();
            $table->foreignId('edited_by')->constrained('users')->restrictOnDelete();
            $table->string('title', 500);
            $table->string('slug', 191)->nullable();
            $table->string('subtitle', 500)->nullable();
            $table->text('summary')->nullable();
            $table->json('body')->nullable();
            $table->longText('body_plain_text')->nullable();
            $table->foreignId('category_id')->nullable()->constrained('categories')->restrictOnDelete();
            $table->foreignId('featured_media_id')->nullable()->constrained('media')->nullOnDelete();
            $table->string('featured_image_caption', 500)->nullable();
            $table->string('featured_image_credit', 255)->nullable();
            $table->string('meta_title', 255)->nullable();
            $table->string('meta_description', 500)->nullable();
            $table->string('canonical_url', 500)->nullable();
            $table->boolean('is_sponsored')->default(false);
            $table->string('sponsor_name', 150)->nullable();
            $table->json('categories_snapshot')->nullable();
            $table->json('tags_snapshot')->nullable();
            $table->json('authors_snapshot')->nullable();
            $table->json('media_snapshot')->nullable();
            $table->json('locations_snapshot')->nullable();
            $table->string('change_summary', 500)->nullable();
            $table->dateTime('submitted_at')->nullable();
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->dateTime('approved_at')->nullable();
            $table->dateTime('scheduled_at')->nullable();
            $table->foreignId('published_by')->nullable()->constrained('users')->nullOnDelete();
            $table->dateTime('published_at')->nullable();
            $table->timestamps();

            $table->unique(['article_id', 'version_number']);
            $table->index(['article_id', 'status']);
            $table->index(['status', 'scheduled_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('article_revisions');
    }
};
