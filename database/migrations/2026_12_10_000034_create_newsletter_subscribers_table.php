<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('newsletter_subscribers', function (Blueprint $table) {
            $table->id();
            $table->string('email', 191)->unique();
            $table->string('name', 150)->nullable();
            $table->boolean('is_active')->default(false);
            $table->string('confirmation_token', 64)->nullable()->unique();
            $table->string('unsubscribe_token', 64)->unique();
            $table->dateTime('confirmed_at')->nullable();
            $table->dateTime('consented_at')->nullable();
            $table->dateTime('unsubscribed_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('newsletter_subscribers');
    }
};
