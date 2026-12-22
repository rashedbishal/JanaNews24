<?php

use App\Domains\Audit\Models\AuditLog;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Models\Correction;
use App\Domains\Identity\Enums\AdminPermission;
use App\Domains\Identity\Models\User;
use Illuminate\Support\Facades\Route;
use Illuminate\Testing\TestResponse;
use Inertia\Testing\AssertableInertia as Assert;

function correctionStaff(): User
{
    return grantAdminPermissions(
        User::factory()->create(),
        AdminPermission::ArticlesCorrect,
    );
}

/**
 * @return array<string, mixed>
 */
function correctionInertiaProps(TestResponse $response): array
{
    preg_match(
        '/<script data-page="app" type="application\\/json">(.*?)<\\/script>/s',
        $response->getContent(),
        $matches,
    );
    $page = json_decode($matches[1] ?? '', true, 512, JSON_THROW_ON_ERROR);

    return $page['props'];
}

it('creates an append-only correction through the permission-protected staff route and shows it in the CMS', function (): void {
    $staff = correctionStaff();
    $article = Article::factory()->create([
        'status' => ArticleStatus::Published,
        'published_at' => now(),
        'go_live_at' => now(),
    ]);

    $this->actingAs($staff)
        ->from(route('admin.articles.show', $article))
        ->post(route('admin.articles.corrections.store', $article), [
            'correction_note' => 'The location was corrected.',
            'previous_text' => 'Old location',
            'corrected_text' => 'Correct location',
            'is_public' => false,
        ])
        ->assertRedirect(route('admin.articles.show', $article));

    $correction = Correction::query()->sole();
    expect($correction->article_id)->toBe($article->getKey())
        ->and($correction->corrected_by)->toBe($staff->getKey())
        ->and($correction->created_at)->not->toBeNull()
        ->and(AuditLog::query()->where('action', 'article.correction_created')
            ->where('entity_id', $article->getKey())->exists())->toBeTrue();

    $this->get(route('admin.articles.show', $article))
        ->assertInertia(fn (Assert $page) => $page
            ->has('corrections', 1)
            ->where('corrections.0.correction_note', 'The location was corrected.')
            ->where('corrections.0.is_public', false));

    expect(fn () => $correction->update(['correction_note' => 'Changed']))
        ->toThrow(LogicException::class, 'Correction records are append-only.')
        ->and(fn () => $correction->delete())
        ->toThrow(LogicException::class, 'Correction records are append-only.');

    expect(Route::has('admin.articles.corrections.update'))->toBeFalse()
        ->and(Route::has('admin.articles.corrections.destroy'))->toBeFalse();
});

it('validates required correction notes and text limits', function (): void {
    $staff = correctionStaff();
    $article = Article::factory()->create([
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);

    $this->actingAs($staff)
        ->from(route('admin.articles.show', $article))
        ->post(route('admin.articles.corrections.store', $article), [
            'previous_text' => str_repeat('p', 2001),
            'corrected_text' => str_repeat('c', 2001),
            'is_public' => true,
        ])
        ->assertSessionHasErrors([
            'correction_note',
            'previous_text',
            'corrected_text',
        ]);

    $this->post(route('admin.articles.corrections.store', $article), [
        'correction_note' => str_repeat('n', 1001),
        'previous_text' => str_repeat('p', 2001),
        'corrected_text' => str_repeat('c', 2001),
        'is_public' => true,
    ])->assertSessionHasErrors([
        'correction_note',
        'previous_text',
        'corrected_text',
    ]);

    expect(Correction::query()->count())->toBe(0);
});

it('shows only public corrections on published articles and never includes correction text in metadata or feeds', function (): void {
    $staff = correctionStaff();
    $article = Article::factory()->create([
        'title' => 'Correction visibility article',
        'slug' => 'correction-visibility-article',
        'status' => ArticleStatus::Published,
        'published_at' => now(),
        'go_live_at' => now(),
    ]);
    $this->actingAs($staff);

    foreach ([
        ['correction_note' => 'Public correction note.', 'is_public' => true],
        ['correction_note' => 'Private correction note.', 'is_public' => false],
    ] as $data) {
        $this->post(route('admin.articles.corrections.store', $article), [
            ...$data,
            'previous_text' => null,
            'corrected_text' => null,
        ])->assertRedirect();
    }

    $articleResponse = $this->get(route('public.articles.show', [
        'id' => $article->getKey(),
        'slug' => $article->slug,
    ]))->assertOk();
    $props = correctionInertiaProps($articleResponse);
    expect($props['article']['corrections'])->toHaveCount(1)
        ->and($props['article']['corrections'][0]['correction_note'])->toBe('Public correction note.')
        ->and(json_encode($props['seo']['json_ld'], JSON_THROW_ON_ERROR))
        ->not->toContain('Public correction note')
        ->not->toContain('Private correction note');

    $this->get(route('public.rss'))
        ->assertOk()
        ->assertDontSee('Public correction note')
        ->assertDontSee('Private correction note');

    $this->get(route('admin.articles.show', $article))
        ->assertInertia(fn (Assert $page) => $page->has('corrections', 2));
});

it('keeps scheduled and archived article corrections off public pages', function (): void {
    $staff = correctionStaff();
    $scheduled = Article::factory()->create([
        'status' => ArticleStatus::Scheduled,
        'go_live_at' => now()->addDay(),
    ]);
    $archived = Article::factory()->create([
        'status' => ArticleStatus::Archived,
        'go_live_at' => now()->subDay(),
    ]);

    $this->actingAs($staff);
    $this->post(route('admin.articles.corrections.store', $scheduled), [
        'correction_note' => 'Not publicly visible.',
        'is_public' => true,
    ])->assertForbidden();

    $this->post(route('admin.articles.corrections.store', $archived), [
        'correction_note' => 'Not publicly visible.',
        'is_public' => true,
    ])->assertRedirect();

    foreach ([$scheduled, $archived] as $article) {
        $this->get(route('public.articles.show', [
            'id' => $article->getKey(),
            'slug' => $article->slug,
        ]))->assertNotFound();
    }
});
