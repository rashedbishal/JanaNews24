<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('advertisements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('campaign_id')->nullable()->constrained('ad_campaigns')->nullOnDelete();
            $table->foreignId('ad_network_id')->nullable()->constrained('ad_networks')->nullOnDelete();
            $table->string('title', 255);
            $table->string('ad_type', 20);
            $table->foreignId('media_id')->nullable()->constrained('media')->nullOnDelete();
            $table->string('target_url', 500)->nullable();
            $table->longText('html_code')->nullable();
            $table->string('network_slot_code', 255)->nullable();
            $table->string('status', 20)->default('active');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('advertisements');
    }
};
