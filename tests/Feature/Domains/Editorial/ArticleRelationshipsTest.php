<?php

use App\Domains\Audit\Models\AuditLog;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Models\ArticleSlugHistory;
use App\Domains\Editorial\Models\Correction;
use Illuminate\Database\Eloquent\Model;

test('article relations load from direct content and live pivots', function () {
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
        'corrections',
        'publicCorrections',
        'slugHistory',
        'comments',
        'approvedComments',
        'featuredMedia',
        'homepageItems',
        'breakingNews',
        'views',
    ];

    $article->load($relations);

    foreach ($relations as $relation) {
        expect($article->relationLoaded($relation))->toBeTrue();
    }

    expect($article->title)->not->toBeEmpty();
});

test('append-only correction, slug history, and audit records reject updates and deletes', function () {
    $article = Article::factory()->create();
    $userId = $article->author_id;

    $records = [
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
