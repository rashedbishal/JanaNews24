<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasColumn('readers', 'avatar_media_id')) {
            Schema::table('readers', function (Blueprint $table) {
                $table->dropForeign(['avatar_media_id']);
            });
            Schema::table('readers', function (Blueprint $table) {
                $table->dropColumn('avatar_media_id');
            });
        }

        if (Schema::hasColumn('media', 'uploaded_by_reader_id')) {
            Schema::table('media', function (Blueprint $table) {
                $table->dropForeign(['uploaded_by_reader_id']);
            });
            Schema::table('media', function (Blueprint $table) {
                $table->dropColumn('uploaded_by_reader_id');
            });
        }
    }

    public function down(): void
    {
        if (! Schema::hasColumn('readers', 'avatar_media_id')) {
            Schema::table('readers', function (Blueprint $table) {
                $table->unsignedBigInteger('avatar_media_id')->nullable();
            });
        }
        if (Schema::hasColumn('readers', 'avatar_media_id')) {
            Schema::table('readers', function (Blueprint $table) {
                $table->foreign('avatar_media_id')->references('id')->on('media')->nullOnDelete();
            });
        }

        if (! Schema::hasColumn('media', 'uploaded_by_reader_id')) {
            Schema::table('media', function (Blueprint $table) {
                $table->unsignedBigInteger('uploaded_by_reader_id')->nullable();
            });
            Schema::table('media', function (Blueprint $table) {
                $table->foreign('uploaded_by_reader_id')->references('id')->on('readers')->nullOnDelete();
            });
        }
    }
};
