<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('media', function (Blueprint $table) {
            $table->id();
            $table->foreignId('uploaded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('uploaded_by_reader_id')->nullable()->constrained('readers')->nullOnDelete();
            $table->string('original_name', 255);
            $table->string('file_name', 191);
            $table->string('disk', 30)->default('media');
            $table->string('storage_path', 500);
            $table->string('mime_type', 100);
            $table->string('file_extension', 10);
            $table->unsignedBigInteger('file_size');
            $table->unsignedInteger('width')->nullable();
            $table->unsignedInteger('height')->nullable();
            $table->unsignedInteger('duration_seconds')->nullable();
            $table->json('variants')->nullable();
            $table->string('alt_text', 500)->nullable();
            $table->text('caption')->nullable();
            $table->string('credit', 255)->nullable();
            $table->string('media_type', 20);
            $table->char('checksum', 64);
            $table->timestamps();
            $table->softDeletes();

            $table->index(['media_type', 'created_at']);
            $table->index('checksum');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('media');
    }
};
