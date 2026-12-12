<?php

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Contributors\Models\Contributor;
use App\Domains\Editorial\Actions\ApproveRevision;
use App\Domains\Editorial\Actions\ArchiveArticle;
use App\Domains\Editorial\Actions\ClaimArticle;
use App\Domains\Editorial\Actions\InvalidateApproval;
use App\Domains\Editorial\Actions\PublishDueArticles;
use App\Domains\Editorial\Actions\PublishRevision;
use App\Domains\Editorial\Actions\RestoreArticle;
use App\Domains\Editorial\Actions\ScheduleRevision;
use App\Domains\Editorial\Actions\SubmitRevision;
use App\Domains\Editorial\Actions\UnscheduleRevision;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Enums\RevisionStatus;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Models\ArticleRevision;
use App\Domains\Identity\Models\Permission;
use App\Domains\Identity\Models\Role;
use App\Domains\Identity\Models\User;
use App\Domains\Media\Models\Media;
use App\Domains\Taxonomy\Models\Category;
use App\Domains\Taxonomy\Models\Tag;
use Carbon\CarbonImmutable;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\SiteSettingSeeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

beforeEach(function (): void {
    $this->seed([PermissionSeeder::class, SiteSettingSeeder::class]);
});

/**
 * @param  list<string>  $permissions
 */
function publishingActor(array $permissions): User
{
    $role = Role::query()->create([
        'name' => 'publishing-'.Str::lower(Str::random(12)),
        'display_name' => 'Publishing role',
        'is_system' => false,
    ]);
    $role->permissions()->sync(Permission::query()->whereIn('name', $permissions)->pluck('id')->all());
    $user = User::factory()->create();
    $user->roles()->attach($role, ['assigned_at' => now()]);

    return $user;
}

/**
 * @return array{Article, User, User}
 */
function approvedPublishingArticle(?Closure $configureRevision = null): array
{
    $author = publishingActor(['articles.submit', 'articles.edit_own']);
    $reviewer = publishingActor([
        'articles.claim',
        'articles.approve',
        'articles.publish',
        'articles.archive',
        'articles.edit_any',
    ]);
    $article = Article::factory()->create(['author_id' => $author->getKey()]);
    $contributor = Contributor::factory()->create();
    $category = $article->category;
    $revision = $article->currentVersion;
    $revision->fill([
        'slug' => 'publish-test',
        'categories_snapshot' => [[
            'id' => (int) $category->getKey(),
            'name' => $category->name,
            'slug' => $category->slug,
            'is_primary' => true,
        ]],
        'authors_snapshot' => [[
            'contributor_id' => (int) $contributor->getKey(),
            'name' => $contributor->name,
            'slug' => $contributor->slug,
            'order' => 1,
            'contribution' => null,
        ]],
        'tags_snapshot' => [],
        'media_snapshot' => [],
        'locations_snapshot' => [],
    ])->save();
    if ($configureRevision !== null) {
        $configureRevision($revision, $article, $contributor);
    }
    $article = app(SubmitRevision::class)->handle($article, $author);
    $article = app(ClaimArticle::class)->handle($article, $reviewer);
    $article = app(ApproveRevision::class)->handle($article, $reviewer);

    return [$article, $author, $reviewer];
}

function assertArticleInvariants(Article $article): void
{
    expect($article->revisions()->where('status', RevisionStatus::Draft->value)->count())->toBeLessThanOrEqual(1)
        ->and($article->revisions()->where('status', RevisionStatus::Published->value)->count())->toBeLessThanOrEqual(1);

    if ($article->published_version_id !== null) {
        expect($article->publishedVersion?->status)->toBe(RevisionStatus::Published);
    }

    if ($article->status === ArticleStatus::Published) {
        expect($article->published_version_id)->not->toBeNull();
    }
}

test('publish copies revision content and replaces every live pivot from snapshots', function (): void {
    $secondary = Category::factory()->create();
    $tag = Tag::factory()->create();
    $secondContributor = Contributor::factory()->create();
    $media = Media::factory()->create();
    $divisionId = DB::table('divisions')->insertGetId([
        'name' => 'ঢাকা',
        'name_en' => 'Dhaka',
        'slug' => 'dhaka-publish-test',
    ]);
    $districtId = DB::table('districts')->insertGetId([
        'division_id' => $divisionId,
        'name' => 'ঢাকা',
        'name_en' => 'Dhaka',
        'slug' => 'dhaka-publish-test',
    ]);
    $upazilaId = DB::table('upazilas')->insertGetId([
        'district_id' => $districtId,
        'name' => 'সাভার',
        'name_en' => 'Savar',
        'slug' => 'savar-publish-test',
    ]);
    $videoId = DB::table('external_videos')->insertGetId([
        'provider' => 'youtube',
        'provider_video_id' => 'publish-test-video',
        'original_url' => 'https://youtu.be/publish-test-video',
        'embed_url' => 'https://www.youtube.com/embed/publish-test-video',
        'title' => 'Test video',
        'created_at' => now(),
        'updated_at' => now(),
    ]);
    [$article, , $publisher] = approvedPublishingArticle(
        function (ArticleRevision $revision, Article $article, Contributor $contributor) use (
            $secondary,
            $tag,
            $secondContributor,
            $media,
            $divisionId,
            $districtId,
            $upazilaId,
            $videoId,
        ): void {
            $revision->fill([
                'title' => 'Published headline',
                'slug' => 'published-headline',
                'subtitle' => 'Published subtitle',
                'summary' => 'Published summary',
                'body' => ['type' => 'doc', 'content' => [['type' => 'paragraph']]],
                'body_plain_text' => 'Published body text',
                'featured_media_id' => $media->getKey(),
                'featured_image_caption' => 'Caption',
                'featured_image_credit' => 'Credit',
                'meta_title' => 'Meta title',
                'meta_description' => 'Meta description',
                'canonical_url' => 'https://example.test/news/canonical',
                'is_sponsored' => true,
                'sponsor_name' => 'Sponsor',
                'categories_snapshot' => [
                    [
                        'id' => (int) $article->category_id,
                        'name' => $article->category->name,
                        'slug' => $article->category->slug,
                        'is_primary' => true,
                    ],
                    [
                        'id' => (int) $secondary->getKey(),
                        'name' => $secondary->name,
                        'slug' => $secondary->slug,
                        'is_primary' => false,
                    ],
                ],
                'tags_snapshot' => [['id' => (int) $tag->getKey(), 'name' => $tag->name, 'slug' => $tag->slug]],
                'authors_snapshot' => [
                    $revision->authors_snapshot[0],
                    [
                        'contributor_id' => (int) $secondContributor->getKey(),
                        'name' => $secondContributor->name,
                        'slug' => $secondContributor->slug,
                        'order' => 2,
                        'contribution' => 'Photographer',
                    ],
                ],
                'media_snapshot' => [
                    [
                        'media_id' => (int) $media->getKey(),
                        'external_video_id' => null,
                        'order' => 0,
                        'caption_override' => 'Attachment caption',
                    ],
                    [
                        'media_id' => null,
                        'external_video_id' => $videoId,
                        'order' => 1,
                        'caption_override' => 'Video caption',
                    ],
                ],
                'locations_snapshot' => [[
                    'division_id' => $divisionId,
                    'district_id' => $districtId,
                    'upazila_id' => $upazilaId,
                    'names' => [
                        'division' => 'ঢাকা',
                        'district' => 'ঢাকা',
                        'upazila' => 'সাভার',
                    ],
                ]],
            ])->save();
        },
    );
    $revision = $article->pendingRevision;

    $this->actingAs($publisher);
    $published = app(PublishRevision::class)->handle($article, (int) $revision->getKey(), $publisher);
    $published->refresh();

    expect($published->status)->toBe(ArticleStatus::Published)
        ->and($published->title)->toBe('Published headline')
        ->and($published->slug)->toBe('published-headline')
        ->and($published->subtitle)->toBe('Published subtitle')
        ->and($published->summary)->toBe('Published summary')
        ->and($published->body)->toBe(['type' => 'doc', 'content' => [['type' => 'paragraph']]])
        ->and($published->body_plain_text)->toBe('Published body text')
        ->and($published->category_id)->toBe($article->category_id)
        ->and($published->featured_media_id)->toBe($media->getKey())
        ->and($published->featured_image_caption)->toBe('Caption')
        ->and($published->featured_image_credit)->toBe('Credit')
        ->and($published->meta_title)->toBe('Meta title')
        ->and($published->meta_description)->toBe('Meta description')
        ->and($published->canonical_url)->toBe('https://example.test/news/canonical')
        ->and($published->is_sponsored)->toBeTrue()
        ->and($published->sponsor_name)->toBe('Sponsor')
        ->and($published->published_version_id)->toBe($revision->getKey())
        ->and($published->pending_revision_id)->toBeNull()
        ->and($published->published_at)->not->toBeNull()
        ->and($published->content_updated_at)->toBeNull()
        ->and($revision->fresh()->status)->toBe(RevisionStatus::Published)
        ->and($published->categories()->count())->toBe(2)
        ->and($published->categories()->wherePivot('is_primary', true)->value('categories.id'))
        ->toBe($article->category_id)
        ->and($published->tags()->pluck('tags.id')->all())->toBe([$tag->getKey()])
        ->and($published->authors()->count())->toBe(2)
        ->and($published->authors()->wherePivot('author_order', 2)->value('contributors.id'))
        ->toBe($secondContributor->getKey())
        ->and($published->media()->count())->toBe(1)
        ->and($published->media()->first()->pivot->caption_override)->toBe('Attachment caption')
        ->and($published->externalVideos()->count())->toBe(1)
        ->and($published->locations()->first()->division_id)->toBe($divisionId)
        ->and($published->locations()->first()->district_id)->toBe($districtId)
        ->and($published->locations()->first()->upazila_id)->toBe($upazilaId)
        ->and(DB::table('article_workflows')->where('article_id', $article->getKey())->where('action', 'publish')->count())
        ->toBe(1)
        ->and(DB::table('audit_logs')->where('action', 'article.published')->count())->toBe(1);
    assertArticleInvariants($published);
});

test('a failed publish rolls content and pivot changes back and a later publish supersedes the old revision', function (): void {
    [$article, , $publisher] = approvedPublishingArticle();
    $this->actingAs($publisher);
    $firstRevision = $article->pendingRevision;
    $article = app(PublishRevision::class)->handle($article, (int) $firstRevision->getKey(), $publisher);

    $nextRevision = $firstRevision->replicate();
    $nextRevision->fill([
        'version_number' => 2,
        'based_on_revision_id' => $firstRevision->getKey(),
        'status' => RevisionStatus::Draft,
        'edited_by' => $publisher->getKey(),
        'published_by' => null,
        'published_at' => null,
        'approved_by' => null,
        'approved_at' => null,
    ])->save();
    $nextRevision->title = 'Replacement title';
    $nextRevision->slug = 'replacement-title';
    $nextRevision->save();
    $nextRevision->status = RevisionStatus::Approved;
    $nextRevision->approved_by = $publisher->getKey();
    $nextRevision->approved_at = now();
    $nextRevision->save();
    $article->pending_revision_id = $nextRevision->getKey();
    $article->current_version_id = $nextRevision->getKey();
    $article->save();

    $failingLogger = Mockery::mock(AuditLogger::class);
    $failingLogger->shouldReceive('log')->once()->andThrow(new RuntimeException('Forced audit failure.'));
    expect(fn () => (new PublishRevision($failingLogger))->handle(
        $article,
        (int) $nextRevision->getKey(),
        $publisher,
    ))->toThrow(RuntimeException::class, 'Forced audit failure.');

    expect($article->fresh()->title)->toBe($firstRevision->title)
        ->and($article->fresh()->published_version_id)->toBe($firstRevision->getKey())
        ->and($nextRevision->fresh()->status)->toBe(RevisionStatus::Approved)
        ->and(DB::table('article_workflows')->where('article_id', $article->getKey())->where('action', 'publish')->count())
        ->toBe(1);

    $republished = app(PublishRevision::class)->handle($article, (int) $nextRevision->getKey(), $publisher);

    expect($republished->title)->toBe('Replacement title')
        ->and($firstRevision->fresh()->status)->toBe(RevisionStatus::Superseded)
        ->and($nextRevision->fresh()->status)->toBe(RevisionStatus::Published)
        ->and($republished->revisions()->where('status', RevisionStatus::Published->value)->count())->toBe(1)
        ->and($republished->content_updated_at)->not->toBeNull()
        ->and($republished->slugHistory()->first()->old_slug)->toBe($firstRevision->slug);
    assertArticleInvariants($republished);
});

test('scheduled approved revisions publish when due and can be unscheduled first', function (): void {
    [$article, , $publisher] = approvedPublishingArticle();
    $this->actingAs($publisher);
    $scheduledAtInput = now('Asia/Dhaka')->addMinutes(10)->format('Y-m-d\TH:i');
    $article = app(ScheduleRevision::class)->handle($article, $publisher, $scheduledAtInput);

    expect($article->status)->toBe(ArticleStatus::Scheduled)
        ->and($article->scheduled_at)->not->toBeNull()
        ->and($article->scheduled_at?->toIso8601String())
        ->toBe(CarbonImmutable::createFromFormat('!Y-m-d\TH:i', $scheduledAtInput, 'Asia/Dhaka')?->utc()->toIso8601String())
        ->and($article->pendingRevision->scheduled_at)->not->toBeNull();

    $article = app(UnscheduleRevision::class)->handle($article, $publisher);
    expect($article->status)->toBe(ArticleStatus::Approved)
        ->and($article->scheduled_at)->toBeNull();

    app(ScheduleRevision::class)->handle($article, $publisher, now('Asia/Dhaka')->addMinutes(10)->format('Y-m-d\TH:i'));
    $this->travel(11)->minutes();
    expect(app(PublishDueArticles::class)->handle())->toBe(1)
        ->and($article->fresh()->status)->toBe(ArticleStatus::Published);
});

test('a failed scheduled publish leaves the revision scheduled and notifies its editor', function (): void {
    [$article, $author, $publisher] = approvedPublishingArticle();
    $revision = $article->pendingRevision;
    $article->category()->update(['is_active' => false]);
    $this->actingAs($publisher);
    app(ScheduleRevision::class)->handle(
        $article,
        $publisher,
        now('Asia/Dhaka')->addMinutes(10)->format('Y-m-d\TH:i'),
    );
    $this->travel(11)->minutes();

    expect(app(PublishDueArticles::class)->handle())->toBe(0)
        ->and($article->fresh()->status)->toBe(ArticleStatus::Scheduled)
        ->and($revision->fresh()->status)->toBe(RevisionStatus::Approved)
        ->and(DB::table('notifications')
            ->where('notifiable_id', $author->getKey())
            ->where('data->action', 'scheduled_publish_failed')
            ->exists())->toBeTrue();
});

test('archive removes homepage placement and deactivates breaking news, then restores published content', function (): void {
    [$article, , $publisher] = approvedPublishingArticle();
    $this->actingAs($publisher);
    $article = app(PublishRevision::class)->handle($article, (int) $article->pending_revision_id, $publisher);
    $sectionId = DB::table('homepage_sections')->insertGetId([
        'name' => 'Top',
        'slug' => 'top',
        'layout_type' => 'grid',
        'source_type' => 'manual',
        'display_order' => 0,
        'max_items' => 6,
        'is_active' => true,
        'created_at' => now(),
        'updated_at' => now(),
    ]);
    DB::table('homepage_items')->insert([
        'section_id' => $sectionId,
        'article_id' => $article->getKey(),
        'display_order' => 0,
        'is_featured' => false,
        'created_at' => now(),
        'updated_at' => now(),
    ]);
    $breakingId = DB::table('breaking_news')->insertGetId([
        'article_id' => $article->getKey(),
        'is_active' => true,
        'display_order' => 0,
        'created_at' => now(),
        'updated_at' => now(),
    ]);

    $archived = app(ArchiveArticle::class)->handle($article, $publisher);
    expect($archived->status)->toBe(ArticleStatus::Archived)
        ->and(DB::table('homepage_items')->where('article_id', $article->getKey())->exists())->toBeFalse()
        ->and(DB::table('breaking_news')->where('id', $breakingId)->value('is_active'))->toBe(0);

    DB::table('articles')->where('id', $article->getKey())->update(['title' => 'Stale archived title']);
    $restored = app(RestoreArticle::class)->handle($archived, $publisher);
    expect($restored->status)->toBe(ArticleStatus::Published)
        ->and($restored->title)->toBe($archived->title)
        ->and($restored->published_version_id)->toBe($archived->published_version_id);
});

test('invalidating unpublished approval clones a draft and clears schedule pointers', function (): void {
    [$article, , $publisher] = approvedPublishingArticle();
    $this->actingAs($publisher);
    $revision = $article->pendingRevision;
    $revision->scheduled_at = now()->addDay();
    $revision->save();
    $article->status = ArticleStatus::Scheduled;
    $article->scheduled_at = now()->addDay();
    $article->save();

    $draftArticle = app(InvalidateApproval::class)->handle($article, $publisher);

    expect($draftArticle->status)->toBe(ArticleStatus::Draft)
        ->and($draftArticle->pending_revision_id)->toBeNull()
        ->and($draftArticle->scheduled_at)->toBeNull()
        ->and($draftArticle->currentVersion->status)->toBe(RevisionStatus::Draft)
        ->and($revision->fresh()->status)->toBe(RevisionStatus::Superseded)
        ->and($draftArticle->workflows()->where('action', 'approval_invalidated')->count())->toBe(1);
    assertArticleInvariants($draftArticle);
});
