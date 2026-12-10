<?php

use App\Domains\Audit\Models\AuditLog;
use App\Domains\Editorial\Enums\RevisionStatus;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Models\ArticleSlugHistory;
use App\Domains\Editorial\Models\ArticleWorkflow;
use App\Domains\Editorial\Models\Correction;
use Illuminate\Database\Eloquent\Model;

test('article factory creates a first revision and all article relationships load', function () {
    $article = Article::factory()->create();

    $relations = [
        'author',
        'category',
        'categories',
        'tags',
        'authors',
        'media',
        'externalVideos',
        'locations',
        'revisions',
        'currentVersion',
        'publishedVersion',
        'pendingRevision',
        'workflows',
        'corrections',
        'slugHistory',
        'comments',
        'approvedComments',
        'assignedEditor',
        'approver',
        'featuredMedia',
        'homepageItems',
        'breakingNews',
        'views',
    ];

    $article->load($relations);

    foreach ($relations as $relation) {
        expect($article->relationLoaded($relation))->toBeTrue();
    }

    expect($article->currentVersion)->not->toBeNull()
        ->and($article->currentVersion->version_number)->toBe(1);
});

test('non-draft revision content cannot be changed', function () {
    $revision = Article::factory()->create()->currentVersion;

    $revision->status = RevisionStatus::PendingReview;
    $revision->save();
    $revision->title .= ' updated';

    expect(fn () => $revision->save())->toThrow(LogicException::class);
});

test('append-only editorial and audit records reject updates and deletes', function () {
    $article = Article::factory()->create();
    $userId = $article->author_id;

    $records = [
        [ArticleWorkflow::query()->create([
            'article_id' => $article->getKey(),
            'actor_id' => $userId,
            'to_status' => 'draft',
            'action' => 'save',
        ]), 'remarks'],
        [ArticleSlugHistory::query()->create([
            'article_id' => $article->getKey(),
            'old_slug' => 'old-slug',
            'new_slug' => 'new-slug',
        ]), 'new_slug'],
        [Correction::query()->create([
            'article_id' => $article->getKey(),
            'corrected_by' => $userId,
            'correction_note' => 'Correction note',
        ]), 'correction_note'],
        [AuditLog::query()->create([
            'user_id' => $userId,
            'action' => 'article.created',
            'entity_type' => Article::class,
            'entity_id' => $article->getKey(),
        ]), 'action'],
    ];

    foreach ($records as [$record, $attribute]) {
        expect($record)->toBeInstanceOf(Model::class);
        $record->forceFill([$attribute => 'changed']);

        expect(fn () => $record->save())->toThrow(LogicException::class);
        expect(fn () => $record->delete())->toThrow(LogicException::class);
    }
});
