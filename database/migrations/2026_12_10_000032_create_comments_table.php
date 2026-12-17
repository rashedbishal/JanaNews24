<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('comments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('article_id')->constrained('articles')->cascadeOnDelete();
            $table->foreignId('parent_id')->nullable()->constrained('comments')->cascadeOnDelete();
            $table->foreignId('reader_id')->nullable()->constrained('readers')->restrictOnDelete();
            $table->string('guest_name', 150)->nullable();
            $table->string('guest_email', 191)->nullable();
            $table->text('body');
            $table->string('status', 20)->default('pending');
            $table->char('ip_hash', 64)->nullable();
            $table->string('user_agent', 500)->nullable();
            $table->foreignId('moderated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->dateTime('moderated_at')->nullable();
            $table->string('moderation_note', 500)->nullable();
            $table->timestamps();

            $table->index(['article_id', 'status', 'created_at']);
            $table->index(['status', 'created_at']);
        });

        if (DB::getDriverName() === 'mysql') {
            DB::statement('ALTER TABLE comments ADD CONSTRAINT comments_author_type_check CHECK ((reader_id IS NOT NULL AND guest_name IS NULL AND guest_email IS NULL) OR (reader_id IS NULL AND guest_name IS NOT NULL AND guest_email IS NOT NULL))');
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('comments');
    }
};
