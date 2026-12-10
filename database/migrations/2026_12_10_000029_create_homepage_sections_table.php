<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('homepage_sections', function (Blueprint $table) {
            $table->id();
            $table->string('name', 150);
            $table->string('slug', 191)->unique();
            $table->text('description')->nullable();
            $table->string('layout_type', 40);
            $table->string('source_type', 20)->default('manual');
            $table->foreignId('source_category_id')->nullable()->constrained('categories')->nullOnDelete();
            $table->unsignedInteger('display_order')->default(0);
            $table->unsignedSmallInteger('max_items')->default(6);
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('homepage_sections');
    }
};
