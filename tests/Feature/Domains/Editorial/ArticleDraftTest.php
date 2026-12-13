<?php

use App\Domains\Contributors\Models\Contributor;
use App\Domains\Editorial\Actions\CreateArticle;
use App\Domains\Editorial\Actions\SaveWorkingDraft;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Enums\ChangeType;
use App\Domains\Editorial\Enums\RevisionStatus;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Models\ArticleRevision;
use App\Domains\Geography\Models\District;
use App\Domains\Geography\Models\Division;
use App\Domains\Identity\Models\User;
use App\Domains\Taxonomy\Models\Category;

function articleDraftUser(): User
{
    return User::factory()->create();
}

/**
 * @return array<string, mixed>
 */
function validArticleDraft(Category $category, Contributor $contributor): array
{
    return [
        'title' => 'প্রাথমিক সংবাদ',
        'slug' => 'prothomik-songbad',
        'body' => [
            'type' => 'doc',
            'content' => [[
                'type' => 'paragraph',
                'content' => [['type' => 'text', 'text' => 'সংবাদের মূল লেখা']],
            ]],
        ],
        'primary_category_id' => $category->getKey(),
        'secondary_category_ids' => [],
        'tag_ids' => [],
        'authors' => [[
            'contributor_id' => $contributor->getKey(),
            'contribution' => null,
        ]],
        'locations' => [],
        'is_sponsored' => false,
        'allow_comments' => true,
        'priority' => 0,
    ];
}

test('creating a draft creates its first revision and points the article to it', function (): void {
    $user = articleDraftUser();
    $this->actingAs($user);
    $category = Category::factory()->create();
    $contributor = Contributor::factory()->create();

    $article = app(CreateArticle::class)->handle(
        $user,
        validArticleDraft($category, $contributor),
    );
    $revision = $article->currentVersion;

    expect($revision)->toBeInstanceOf(ArticleRevision::class)
        ->and($revision->version_number)->toBe(1)
        ->and($revision->status)->toBe(RevisionStatus::Draft)
        ->and($revision->change_type)->toBe(ChangeType::Initial)
        ->and((int) $article->current_version_id)->toBe((int) $revision->getKey())
        ->and($article->revisions()->count())->toBe(1)
        ->and($article->status)->toBe(ArticleStatus::Draft)
        ->and($article->categories()->count())->toBe(0)
        ->and($article->tags()->count())->toBe(0)
        ->and($revision->categories_snapshot[0]['id'])->toBe((int) $category->getKey())
        ->and($revision->authors_snapshot[0]['contributor_id'])->toBe((int) $contributor->getKey());
});

test('every active staff member can view the article list', function (): void {
    $reporter = articleDraftUser();

    $this->actingAs($reporter)
        ->get(route('admin.articles.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page->component('admin/articles/index'));

    $staffWithoutArticleAccess = articleDraftUser();

    $this->actingAs($staffWithoutArticleAccess)
        ->get(route('admin.articles.index'))
        ->assertOk();
});

test('saving a working draft updates the existing revision and mirrors unpublished content', function (): void {
    $user = articleDraftUser();
    $this->actingAs($user);
    $category = Category::factory()->create();
    $contributor = Contributor::factory()->create();
    $article = app(CreateArticle::class)->handle(
        $user,
        validArticleDraft($category, $contributor),
    );
    $revisionId = (int) $article->current_version_id;
    $data = validArticleDraft($category, $contributor);
    $data['title'] = 'সংবাদ হালনাগাদ';
    $data['slug'] = 'songbad-halonagad';

    $revision = app(SaveWorkingDraft::class)->handle($article, $user, $data);
    $article->refresh();

    expect((int) $revision->getKey())->toBe($revisionId)
        ->and($article->revisions()->count())->toBe(1)
        ->and($revision->title)->toBe('সংবাদ হালনাগাদ')
        ->and($article->title)->toBe('সংবাদ হালনাগাদ')
        ->and($article->slug)->toBe('songbad-halonagad');
});

test('saving a working draft does not overwrite published article content', function (): void {
    $user = articleDraftUser();
    $this->actingAs($user);
    $category = Category::factory()->create();
    $contributor = Contributor::factory()->create();
    $article = app(CreateArticle::class)->handle(
        $user,
        validArticleDraft($category, $contributor),
    );
    $publishedRevision = $article->currentVersion;
    $publishedRevision->status = RevisionStatus::Published;
    $publishedRevision->save();

    $workingRevision = $publishedRevision->replicate();
    $workingRevision->fill([
        'version_number' => 2,
        'status' => RevisionStatus::Draft,
        'change_type' => ChangeType::Minor,
        'title' => 'প্রকাশিত সংবাদ',
    ])->save();

    $article->forceFill([
        'current_version_id' => $workingRevision->getKey(),
        'published_version_id' => $publishedRevision->getKey(),
        'status' => ArticleStatus::Published,
        'title' => 'প্রকাশিত সংবাদ',
    ])->save();
    $data = validArticleDraft($category, $contributor);
    $data['title'] = 'কাজের খসড়া';
    $data['slug'] = 'kajer-khosra';

    expect($article->refresh()->status)->toBe(ArticleStatus::Published)
        ->and($article->published_version_id)->not->toBeNull()
        ->and($article->currentVersion->status)->toBe(RevisionStatus::Draft);

    app(SaveWorkingDraft::class)->handle($article->refresh(), $user, $data);

    expect($article->refresh()->title)->toBe('প্রকাশিত সংবাদ')
        ->and($article->currentVersion->title)->toBe('কাজের খসড়া')
        ->and($article->revisions()->count())->toBe(2);
});

test('active staff can edit another staff member working draft', function (): void {
    $author = User::factory()->create();
    $category = Category::factory()->create();
    $article = Article::factory()->create([
        'author_id' => $author->getKey(),
        'category_id' => $category->getKey(),
    ]);
    $reporter = articleDraftUser();
    $contributor = Contributor::factory()->create();

    $this->actingAs($reporter)
        ->put(route('admin.articles.update', $article), validArticleDraft($category, $contributor))
        ->assertRedirect(route('admin.articles.edit', $article));
});

test('draft requests reject districts that do not belong to the selected division', function (): void {
    $user = articleDraftUser();
    $this->actingAs($user);
    $category = Category::factory()->create();
    $contributor = Contributor::factory()->create();
    $division = Division::query()->create([
        'name' => 'ঢাকা',
        'name_en' => 'Dhaka',
        'slug' => 'dhaka-'.Str::lower(Str::random(6)),
    ]);
    $otherDivision = Division::query()->create([
        'name' => 'চট্টগ্রাম',
        'name_en' => 'Chattogram',
        'slug' => 'chattogram-'.Str::lower(Str::random(6)),
    ]);
    $district = District::query()->create([
        'division_id' => $division->getKey(),
        'name' => 'ঢাকা',
        'name_en' => 'Dhaka',
        'slug' => 'dhaka-'.Str::lower(Str::random(6)),
    ]);
    $data = validArticleDraft($category, $contributor);
    $data['locations'] = [[
        'division_id' => $otherDivision->getKey(),
        'district_id' => $district->getKey(),
        'upazila_id' => null,
    ]];

    $this->from(route('admin.articles.create'))
        ->post(route('admin.articles.store'), $data)
        ->assertSessionHasErrors('locations.0.district_id');

    expect(Article::query()->count())->toBe(0);
});
