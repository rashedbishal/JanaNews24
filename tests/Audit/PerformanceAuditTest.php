<?php

use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Enums\AdminPermission;
use App\Domains\Identity\Models\User;
use App\Domains\Taxonomy\Models\Category;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

uses(TestCase::class, RefreshDatabase::class);

it('checks article list and public latest query counts with 501 rows', function (): void {
    $staff = grantAdminPermissions(
        User::factory()->create(),
        AdminPermission::ArticlesView,
    );
    $category = Category::factory()->create();
    $author = User::factory()->create();

    for ($index = 0; $index < 501; $index++) {
        Article::factory()->create([
            'author_id' => $author->getKey(),
            'category_id' => $category->getKey(),
            'title' => "Audit article {$index}",
            'slug' => "audit-article-{$index}",
            'status' => 'published',
            'published_at' => now()->subMinutes($index),
        ]);
    }

    DB::flushQueryLog();
    DB::enableQueryLog();
    $this->actingAs($staff)
        ->get(route('admin.articles.index'))
        ->assertOk();
    $adminQueries = count(DB::getQueryLog());
    DB::disableQueryLog();

    DB::flushQueryLog();
    DB::enableQueryLog();
    $this->get(route('public.latest'))
        ->assertOk();
    $publicQueries = count(DB::getQueryLog());
    DB::disableQueryLog();

    $plan = DB::select(
        "EXPLAIN SELECT id FROM articles WHERE status = 'published' ORDER BY published_at DESC, id DESC LIMIT 20",
    );

    expect($adminQueries)->toBeLessThan(25)
        ->and($publicQueries)->toBeLessThan(20)
        ->and($plan)->not->toBe([]);
})->skip(fn (): bool => env('RUN_AUDIT_TESTS') !== '1');
