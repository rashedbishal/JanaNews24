<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        $this->backfillLiveRelations();

        DB::table('site_settings')
            ->whereIn('setting_key', [
                'editorial.material_body_threshold',
                'editorial.default_review_hours',
            ])
            ->delete();

        DB::table('articles')
            ->whereNotIn('status', ['published', 'scheduled', 'archived'])
            ->update(['status' => 'archived']);

        Schema::table('corrections', function (Blueprint $table): void {
            $table->dropForeign(['revision_id']);
            $table->dropColumn('revision_id');
        });

        Schema::table('articles', function (Blueprint $table): void {
            $table->dropForeign(['current_version_id']);
            $table->dropForeign(['published_version_id']);
            $table->dropForeign(['pending_revision_id']);
            $table->dropForeign(['assigned_editor_id']);
            $table->dropForeign(['approved_by']);
            $table->dropIndex(['assigned_editor_id', 'status']);
            $table->dropIndex(['scheduled_at']);
            $table->dropColumn([
                'assigned_editor_id',
                'claimed_at',
                'review_deadline_at',
                'current_version_id',
                'published_version_id',
                'pending_revision_id',
                'approved_by',
                'approved_at',
                'scheduled_at',
            ]);
            $table->string('status', 30)->default('archived')->change();
        });

        Schema::dropIfExists('article_workflows');
        Schema::dropIfExists('article_revisions');
    }

    public function down(): void
    {
        Schema::create('article_revisions', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('article_id')->constrained('articles')->restrictOnDelete();
            $table->unsignedInteger('version_number');
            $table->foreignId('based_on_revision_id')->nullable()->constrained('article_revisions')->nullOnDelete();
            $table->string('status', 20)->default('draft');
            $table->string('change_type', 20)->default('initial');
            $table->boolean('auto_flagged_material')->default(false);
            $table->json('flag_reasons')->nullable();
            $table->foreignId('classified_by')->nullable()->constrained('users')->nullOnDelete();
            $table->dateTime('classified_at')->nullable();
            $table->text('classification_remarks')->nullable();
            $table->foreignId('edited_by')->constrained('users')->restrictOnDelete();
            $table->string('title', 500);
            $table->string('slug', 191)->nullable();
            $table->string('subtitle', 500)->nullable();
            $table->text('summary')->nullable();
            $table->json('body')->nullable();
            $table->longText('body_plain_text')->nullable();
            $table->foreignId('category_id')->nullable()->constrained('categories')->restrictOnDelete();
            $table->foreignId('featured_media_id')->nullable()->constrained('media')->nullOnDelete();
            $table->string('featured_image_caption', 500)->nullable();
            $table->string('featured_image_credit', 255)->nullable();
            $table->string('meta_title', 255)->nullable();
            $table->string('meta_description', 500)->nullable();
            $table->string('canonical_url', 500)->nullable();
            $table->boolean('is_sponsored')->default(false);
            $table->string('sponsor_name', 150)->nullable();
            $table->json('categories_snapshot')->nullable();
            $table->json('tags_snapshot')->nullable();
            $table->json('authors_snapshot')->nullable();
            $table->json('media_snapshot')->nullable();
            $table->json('locations_snapshot')->nullable();
            $table->string('change_summary', 500)->nullable();
            $table->dateTime('submitted_at')->nullable();
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->dateTime('approved_at')->nullable();
            $table->dateTime('scheduled_at')->nullable();
            $table->foreignId('published_by')->nullable()->constrained('users')->nullOnDelete();
            $table->dateTime('published_at')->nullable();
            $table->timestamps();

            $table->unique(['article_id', 'version_number']);
            $table->index(['article_id', 'status']);
            $table->index(['status', 'scheduled_at']);
        });

        Schema::create('article_workflows', function (Blueprint $table): void {
            $table->id();
            $table->foreignId('article_id')->constrained('articles')->restrictOnDelete();
            $table->foreignId('revision_id')->nullable()->constrained('article_revisions')->nullOnDelete();
            $table->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('from_status', 30)->nullable();
            $table->string('to_status', 30);
            $table->string('action', 40);
            $table->text('remarks')->nullable();
            $table->dateTime('created_at')->useCurrent();

            $table->index(['article_id', 'created_at']);
        });

        Schema::table('articles', function (Blueprint $table): void {
            $table->foreignId('assigned_editor_id')->nullable()->after('category_id')->constrained('users')->nullOnDelete();
            $table->dateTime('claimed_at')->nullable();
            $table->dateTime('review_deadline_at')->nullable();
            $table->unsignedBigInteger('current_version_id')->nullable();
            $table->unsignedBigInteger('published_version_id')->nullable();
            $table->unsignedBigInteger('pending_revision_id')->nullable();
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->dateTime('approved_at')->nullable();
            $table->dateTime('scheduled_at')->nullable();
            $table->index('scheduled_at');
            $table->index(['assigned_editor_id', 'status']);
            $table->foreign('current_version_id')->references('id')->on('article_revisions')->nullOnDelete();
            $table->foreign('published_version_id')->references('id')->on('article_revisions')->nullOnDelete();
            $table->foreign('pending_revision_id')->references('id')->on('article_revisions')->nullOnDelete();
            $table->string('status', 30)->default('draft')->change();
        });

        Schema::table('corrections', function (Blueprint $table): void {
            $table->foreignId('revision_id')->nullable()->after('article_id')
                ->constrained('article_revisions')->nullOnDelete();
        });
    }

    private function backfillLiveRelations(): void
    {
        DB::table('articles')
            ->select([
                'id',
                'category_id',
                'current_version_id',
                'published_version_id',
                'pending_revision_id',
            ])
            ->orderBy('id')
            ->chunkById(100, function ($articles): void {
                foreach ($articles as $article) {
                    $revisionId = $article->published_version_id
                        ?? $article->current_version_id
                        ?? $article->pending_revision_id;
                    $revision = $revisionId === null
                        ? null
                        : DB::table('article_revisions')
                            ->where('id', $revisionId)
                            ->first([
                                'categories_snapshot',
                                'tags_snapshot',
                                'authors_snapshot',
                                'media_snapshot',
                                'locations_snapshot',
                            ]);
                    $snapshots = $revision === null ? [] : get_object_vars($revision);

                    $this->backfillCategories(
                        (int) $article->id,
                        (int) $article->category_id,
                        $snapshots['categories_snapshot'] ?? null,
                    );
                    $this->backfillTags((int) $article->id, $snapshots['tags_snapshot'] ?? null);
                    $this->backfillAuthors((int) $article->id, $snapshots['authors_snapshot'] ?? null);
                    $this->backfillMedia((int) $article->id, $snapshots['media_snapshot'] ?? null);
                    $this->backfillLocations((int) $article->id, $snapshots['locations_snapshot'] ?? null);
                }
            });
    }

    private function backfillCategories(int $articleId, int $primaryCategoryId, mixed $rawSnapshot): void
    {
        if (DB::table('article_categories')->where('article_id', $articleId)->exists()) {
            return;
        }

        $snapshot = $this->decode($rawSnapshot);
        $categories = [];

        foreach ($snapshot as $item) {
            if (! is_array($item) || ! isset($item['id']) || ! is_numeric($item['id'])) {
                continue;
            }

            $categoryId = (int) $item['id'];
            if (DB::table('categories')->where('id', $categoryId)->exists()) {
                $categories[$categoryId] = (bool) ($item['is_primary'] ?? false);
            }
        }

        if ($categories === []) {
            $categories[$primaryCategoryId] = true;
        } elseif (! in_array(true, $categories, true)) {
            $categories[$primaryCategoryId] = true;
        }

        $primarySet = false;
        $rows = [];
        foreach ($categories as $categoryId => $isPrimary) {
            $isPrimary = $isPrimary && ! $primarySet;
            $primarySet = $primarySet || $isPrimary;
            $rows[] = [
                'article_id' => $articleId,
                'category_id' => $categoryId,
                'is_primary' => $isPrimary,
                'created_at' => now(),
            ];
        }

        DB::table('article_categories')->insert($rows);
    }

    private function backfillTags(int $articleId, mixed $rawSnapshot): void
    {
        if (DB::table('article_tags')->where('article_id', $articleId)->exists()) {
            return;
        }

        $rows = [];
        foreach ($this->decode($rawSnapshot) as $item) {
            $tagId = is_array($item) && isset($item['id']) && is_numeric($item['id'])
                ? (int) $item['id']
                : null;
            if ($tagId !== null && DB::table('tags')->where('id', $tagId)->exists()) {
                $rows[$tagId] = ['article_id' => $articleId, 'tag_id' => $tagId];
            }
        }

        if ($rows !== []) {
            DB::table('article_tags')->insert(array_values($rows));
        }
    }

    private function backfillAuthors(int $articleId, mixed $rawSnapshot): void
    {
        if (DB::table('article_authors')->where('article_id', $articleId)->exists()) {
            return;
        }

        $rows = [];
        foreach ($this->decode($rawSnapshot) as $index => $item) {
            $contributorId = is_array($item) && isset($item['contributor_id']) && is_numeric($item['contributor_id'])
                ? (int) $item['contributor_id']
                : null;
            if ($contributorId === null || ! DB::table('contributors')->where('id', $contributorId)->exists()) {
                continue;
            }

            $rows[$contributorId] = [
                'article_id' => $articleId,
                'contributor_id' => $contributorId,
                'author_order' => (int) ($item['order'] ?? $index + 1),
                'contribution' => is_string($item['contribution'] ?? null) ? $item['contribution'] : null,
            ];
        }

        if ($rows !== []) {
            DB::table('article_authors')->insert(array_values($rows));
        }
    }

    private function backfillMedia(int $articleId, mixed $rawSnapshot): void
    {
        if (DB::table('article_media')->where('article_id', $articleId)->exists()) {
            return;
        }

        $rows = [];
        foreach ($this->decode($rawSnapshot) as $index => $item) {
            if (! is_array($item)) {
                continue;
            }

            $mediaId = isset($item['media_id']) && is_numeric($item['media_id']) ? (int) $item['media_id'] : null;
            $videoId = isset($item['external_video_id']) && is_numeric($item['external_video_id'])
                ? (int) $item['external_video_id']
                : null;
            if (($mediaId === null) === ($videoId === null)) {
                continue;
            }
            if ($mediaId !== null && ! DB::table('media')->where('id', $mediaId)->exists()) {
                continue;
            }
            if ($videoId !== null && ! DB::table('external_videos')->where('id', $videoId)->exists()) {
                continue;
            }

            $key = $mediaId === null ? "video:{$videoId}" : "media:{$mediaId}";
            $rows[$key] = [
                'article_id' => $articleId,
                'media_id' => $mediaId,
                'external_video_id' => $videoId,
                'display_order' => (int) ($item['order'] ?? $index),
                'caption_override' => is_string($item['caption_override'] ?? null) ? $item['caption_override'] : null,
                'created_at' => now(),
            ];
        }

        if ($rows !== []) {
            DB::table('article_media')->insert(array_values($rows));
        }
    }

    private function backfillLocations(int $articleId, mixed $rawSnapshot): void
    {
        if (DB::table('article_locations')->where('article_id', $articleId)->exists()) {
            return;
        }

        $rows = [];
        foreach ($this->decode($rawSnapshot) as $item) {
            if (! is_array($item) || ! isset($item['division_id']) || ! is_numeric($item['division_id'])) {
                continue;
            }

            $divisionId = (int) $item['division_id'];
            $districtId = isset($item['district_id']) && is_numeric($item['district_id'])
                ? (int) $item['district_id']
                : null;
            $upazilaId = isset($item['upazila_id']) && is_numeric($item['upazila_id'])
                ? (int) $item['upazila_id']
                : null;
            if (! DB::table('divisions')->where('id', $divisionId)->exists()) {
                continue;
            }
            if ($districtId !== null && ! DB::table('districts')->where('id', $districtId)->where('division_id', $divisionId)->exists()) {
                continue;
            }
            if ($upazilaId !== null && ($districtId === null || ! DB::table('upazilas')->where('id', $upazilaId)->where('district_id', $districtId)->exists())) {
                continue;
            }

            $key = "{$divisionId}:".($districtId ?? 0).':'.($upazilaId ?? 0);
            $rows[$key] = [
                'article_id' => $articleId,
                'division_id' => $divisionId,
                'district_id' => $districtId,
                'upazila_id' => $upazilaId,
                'created_at' => now(),
            ];
        }

        if ($rows !== []) {
            DB::table('article_locations')->insert(array_values($rows));
        }
    }

    /**
     * @return list<mixed>
     */
    private function decode(mixed $value): array
    {
        if (is_array($value)) {
            return array_is_list($value) ? $value : [];
        }
        if (! is_string($value)) {
            return [];
        }

        $decoded = json_decode($value, true);

        return is_array($decoded) && array_is_list($decoded) ? $decoded : [];
    }
};
