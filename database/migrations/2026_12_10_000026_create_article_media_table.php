<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('article_media', function (Blueprint $table) {
            $table->id();
            $table->foreignId('article_id')->constrained('articles')->cascadeOnDelete();
            $table->foreignId('media_id')->nullable()->constrained('media')->restrictOnDelete();
            $table->foreignId('external_video_id')->nullable()->constrained('external_videos')->restrictOnDelete();
            $table->unsignedSmallInteger('display_order')->default(0);
            $table->text('caption_override')->nullable();
            $table->dateTime('created_at')->useCurrent();

            $table->index(['article_id', 'display_order']);
        });

        if (DB::getDriverName() === 'mysql') {
            DB::statement('ALTER TABLE article_media ADD CONSTRAINT article_media_exactly_one_source_check CHECK ((media_id IS NOT NULL) + (external_video_id IS NOT NULL) = 1)');
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('article_media');
    }
};
