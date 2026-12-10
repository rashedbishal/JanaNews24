<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('article_locations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('article_id')->constrained('articles')->cascadeOnDelete();
            $table->foreignId('division_id')->constrained('divisions')->restrictOnDelete();
            $table->foreignId('district_id')->nullable()->constrained('districts')->restrictOnDelete();
            $table->foreignId('upazila_id')->nullable()->constrained('upazilas')->restrictOnDelete();
            $table->dateTime('created_at')->useCurrent();

            $table->index('division_id');
            $table->index('district_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('article_locations');
    }
};
