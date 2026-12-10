<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('contributors', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->unique()->constrained('users')->nullOnDelete();
            $table->string('name', 150);
            $table->string('name_en', 150)->nullable();
            $table->string('slug', 191)->unique();
            $table->string('designation', 150)->nullable();
            $table->text('bio')->nullable();
            $table->foreignId('profile_media_id')->nullable()->constrained('media')->nullOnDelete();
            $table->string('contributor_type', 30);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->softDeletes();

            $table->index(['contributor_type', 'is_active']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('contributors');
    }
};
