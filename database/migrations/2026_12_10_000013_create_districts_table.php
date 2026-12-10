<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('districts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('division_id')->constrained('divisions')->restrictOnDelete();
            $table->string('name', 50);
            $table->string('name_en', 50);
            $table->string('slug', 100)->unique();

            $table->index('division_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('districts');
    }
};
