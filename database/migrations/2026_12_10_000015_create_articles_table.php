<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\MySqlConnection;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        // A table left by an attempt that stopped before the index was added is kept.
        if (! Schema::hasTable('articles')) {
            $this->createArticlesTable();
        }

        $this->addFullTextIndex();
    }

    private function createArticlesTable(): void
    {
        Schema::create('articles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('author_id')->constrained('users')->restrictOnDelete();
            $table->foreignId('category_id')->constrained('categories')->restrictOnDelete();
            $table->foreignId('assigned_editor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->dateTime('claimed_at')->nullable();
            $table->dateTime('review_deadline_at')->nullable();
            $table->unsignedBigInteger('current_version_id')->nullable();
            $table->unsignedBigInteger('published_version_id')->nullable();
            $table->unsignedBigInteger('pending_revision_id')->nullable();
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->dateTime('approved_at')->nullable();
            $table->string('title', 500);
            $table->string('slug', 191)->nullable();
            $table->string('subtitle', 500)->nullable();
            $table->text('summary')->nullable();
            $table->json('body')->nullable();
            $table->longText('body_plain_text')->nullable();
            $table->foreignId('featured_media_id')->nullable()->constrained('media')->nullOnDelete();
            $table->string('featured_image_caption', 500)->nullable();
            $table->string('featured_image_credit', 255)->nullable();
            $table->string('meta_title', 255)->nullable();
            $table->string('meta_description', 500)->nullable();
            $table->string('canonical_url', 500)->nullable();
            $table->boolean('is_sponsored')->default(false);
            $table->string('sponsor_name', 150)->nullable();
            $table->string('status', 30)->default('draft');
            $table->unsignedTinyInteger('priority')->default(0);
            $table->boolean('is_featured')->default(false);
            $table->boolean('allow_comments')->default(true);
            $table->dateTime('published_at')->nullable();
            $table->dateTime('content_updated_at')->nullable();
            $table->dateTime('scheduled_at')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['status', 'published_at']);
            $table->index(['category_id', 'published_at']);
            $table->index(['author_id', 'created_at']);
            $table->index('scheduled_at');
            $table->index(['assigned_editor_id', 'status']);
            $table->index('slug');
        });
    }

    /**
     * The ngram parser is MySQL-only. MariaDB (for example Hostinger) has none, so
     * there the site searches with LIKE matching and needs no index.
     */
    private function addFullTextIndex(): void
    {
        $connection = DB::connection();

        if (! $connection instanceof MySqlConnection || $connection->isMaria()) {
            return;
        }

        if (! Schema::hasIndex('articles', 'ft_articles_search')) {
            DB::statement('ALTER TABLE articles ADD FULLTEXT ft_articles_search (title, summary, body_plain_text) WITH PARSER ngram');
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('articles');
    }
};
