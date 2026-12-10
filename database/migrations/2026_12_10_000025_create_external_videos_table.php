<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('external_videos', function (Blueprint $table) {
            $table->id();
            $table->string('provider', 20);
            $table->string('provider_video_id', 100);
            $table->string('original_url', 500);
            $table->string('embed_url', 500);
            $table->string('title', 500);
            $table->text('description')->nullable();
            $table->foreignId('thumbnail_media_id')->nullable()->constrained('media')->nullOnDelete();
            $table->unsignedInteger('duration_seconds')->nullable();
            $table->text('caption')->nullable();
            $table->string('credit', 255)->nullable();
            $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->softDeletes();

            $table->unique(['provider', 'provider_video_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('external_videos');
    }
};
