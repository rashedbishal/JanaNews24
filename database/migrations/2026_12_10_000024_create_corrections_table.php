<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('corrections', function (Blueprint $table) {
            $table->id();
            $table->foreignId('article_id')->constrained('articles')->restrictOnDelete();
            $table->foreignId('revision_id')->nullable()->constrained('article_revisions')->nullOnDelete();
            $table->foreignId('corrected_by')->constrained('users')->restrictOnDelete();
            $table->text('correction_note');
            $table->text('previous_text')->nullable();
            $table->text('corrected_text')->nullable();
            $table->boolean('is_public')->default(true);
            $table->dateTime('created_at')->useCurrent();

            $table->index(['article_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('corrections');
    }
};
