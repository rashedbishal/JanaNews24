<?php

use App\Domains\Audit\Models\AuditLog;
use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Enums\AdminPermission;
use App\Domains\Identity\Models\User;
use App\Domains\Taxonomy\Models\Tag;
use Illuminate\Support\Facades\DB;

it('audits tag create, update and delete with old and new values', function (): void {
    $staff = grantAdminPermissions(
        User::factory()->create(),
        AdminPermission::TagsCreate,
        AdminPermission::TagsEdit,
        AdminPermission::TagsDelete,
    );
    $this->actingAs($staff);

    $this->post(route('admin.tags.store'), [
        'name' => 'Audit tag',
        'slug' => 'audit-tag',
    ])->assertRedirect();

    $tag = Tag::query()->where('slug', 'audit-tag')->firstOrFail();
    expect(AuditLog::query()->where('action', 'tag.created')->exists())->toBeTrue();

    $this->put(route('admin.tags.update', $tag), [
        'name' => 'Updated audit tag',
        'slug' => 'updated-audit-tag',
    ])->assertRedirect();

    $article = Article::factory()->create();
    DB::table('article_tags')->insert([
        'article_id' => $article->getKey(),
        'tag_id' => $tag->getKey(),
    ]);

    $this->delete(route('admin.tags.destroy', $tag))->assertRedirect();

    $deleted = AuditLog::query()
        ->where('action', 'tag.deleted')
        ->latest('id')
        ->firstOrFail();

    expect($deleted->old_values)->toMatchArray([
        'id' => (int) $tag->getKey(),
        'name' => 'Updated audit tag',
        'slug' => 'updated-audit-tag',
        'article_count' => 1,
    ])
        ->and(DB::table('article_tags')->where('tag_id', $tag->getKey())->exists())
        ->toBeFalse();
});

it('allows deleting a tag referenced only by a soft-deleted article', function (): void {
    $staff = grantAdminPermissions(
        User::factory()->create(),
        AdminPermission::TagsDelete,
    );
    $this->actingAs($staff);
    $tag = Tag::factory()->create();
    $article = Article::factory()->create();
    DB::table('article_tags')->insert([
        'article_id' => $article->getKey(),
        'tag_id' => $tag->getKey(),
    ]);
    $article->delete();

    $this->delete(route('admin.tags.destroy', $tag))->assertRedirect();

    $audit = AuditLog::query()->where('action', 'tag.deleted')
        ->latest('id')
        ->firstOrFail();

    expect($audit->old_values['article_count'])->toBe(0);
});
