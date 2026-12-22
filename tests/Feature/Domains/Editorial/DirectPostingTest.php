<?php

use App\Domains\Contributors\Models\Contributor;
use App\Domains\Editorial\Actions\PostArchivedArticle;
use App\Domains\Editorial\Actions\PostArticle;
use App\Domains\Editorial\Actions\PublishDueArticles;
use App\Domains\Editorial\Actions\UpdateArticle;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Events\ArticlePublished;
use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Enums\AdminPermission;
use App\Domains\Identity\Models\User;
use App\Domains\Media\Enums\MediaType;
use App\Domains\Media\Models\ExternalVideo;
use App\Domains\Media\Models\Media;
use App\Domains\Taxonomy\Models\Category;
use Carbon\Carbon;
use Carbon\CarbonImmutable;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use Inertia\Testing\AssertableInertia as Assert;

function directPostingStaff(): User
{
    return grantAdminPermissions(
        User::factory()->create(),
        AdminPermission::ArticlesCreate,
        AdminPermission::ArticlesEdit,
        AdminPermission::ArticlesArchive,
        AdminPermission::ArticlesCorrect,
        AdminPermission::ArticlesView,
    );
}

/**
 * @return array<string, mixed>
 */
function directArticleData(Category $category, Contributor $contributor, string $status = 'published'): array
{
    return [
        'title' => 'প্রত্যক্ষ প্রকাশের সংবাদ',
        'slug' => 'protyokkho-prokash-songbad',
        'body' => [
            'type' => 'doc',
            'content' => [[
                'type' => 'paragraph',
                'content' => [['type' => 'text', 'text' => 'সংবাদের মূল লেখা']],
            ]],
        ],
        'primary_category_id' => (int) $category->getKey(),
        'secondary_category_ids' => [],
        'tag_ids' => [],
        'authors' => [[
            'contributor_id' => (int) $contributor->getKey(),
            'contribution' => null,
        ]],
        'locations' => [],
        'is_sponsored' => false,
        'allow_comments' => true,
        'priority' => 0,
        'status' => $status,
    ];
}

it('posts article content and live relations without creating revisions', function (): void {
    Event::fake([ArticlePublished::class]);
    $actor = directPostingStaff();
    $this->actingAs($actor);
    $category = Category::factory()->create();
    $contributor = Contributor::factory()->create();

    $article = app(PostArticle::class)->handle(
        $actor,
        directArticleData($category, $contributor),
    );

    expect($article->status)->toBe(ArticleStatus::Published)
        ->and($article->title)->toBe('প্রত্যক্ষ প্রকাশের সংবাদ')
        ->and($article->published_at)->not->toBeNull()
        ->and($article->go_live_at)->not->toBeNull()
        ->and($article->categories()->whereKey($category->getKey())->exists())->toBeTrue()
        ->and($article->authors()->whereKey($contributor->getKey())->exists())->toBeTrue()
        ->and(Schema::hasTable('article_revisions'))->toBeFalse();

    Event::assertDispatched(ArticlePublished::class);
});

it('writes body embedded media and videos to live article pivots', function (): void {
    $actor = directPostingStaff();
    $category = Category::factory()->create();
    $contributor = Contributor::factory()->create();
    $media = Media::factory()->create(['media_type' => MediaType::Image]);
    $video = ExternalVideo::query()->create([
        'provider' => 'youtube',
        'provider_video_id' => 'body_video',
        'original_url' => 'https://youtu.be/body_video',
        'embed_url' => 'https://www.youtube-nocookie.com/embed/body_video',
        'title' => 'Body video',
        'created_by' => $actor->getKey(),
    ]);
    $data = directArticleData($category, $contributor);
    $data['body'] = [
        'type' => 'doc',
        'content' => [
            [
                'type' => 'image',
                'attrs' => [
                    'mediaId' => (int) $media->getKey(),
                    'src' => $media->url,
                    'alt' => null,
                    'caption' => null,
                    'credit' => null,
                ],
            ],
            [
                'type' => 'videoEmbed',
                'attrs' => [
                    'externalVideoId' => (int) $video->getKey(),
                    'provider' => 'youtube',
                    'providerVideoId' => 'body_video',
                    'caption' => null,
                ],
            ],
            [
                'type' => 'relatedLink',
                'attrs' => [
                    'articleId' => 123,
                    'title' => 'Related story',
                ],
            ],
        ],
    ];

    $article = app(PostArticle::class)->handle($actor, $data);

    expect($article->media()->whereKey($media->getKey())->exists())->toBeTrue()
        ->and($article->externalVideos()->whereKey($video->getKey())->exists())->toBeTrue()
        ->and(DB::table('article_media')
            ->where('article_id', $article->getKey())
            ->where('external_video_id', $video->getKey())
            ->exists())->toBeTrue();
});

it('persists rich article structures and extracts their plain text', function (): void {
    $actor = directPostingStaff();
    $category = Category::factory()->create();
    $contributor = Contributor::factory()->create();
    $data = directArticleData($category, $contributor);
    $data['body'] = [
        'type' => 'doc',
        'content' => [
            [
                'type' => 'heading',
                'attrs' => ['level' => 2],
                'content' => [['type' => 'text', 'text' => 'শিরোনাম']],
            ],
            [
                'type' => 'bulletList',
                'content' => [[
                    'type' => 'listItem',
                    'content' => [[
                        'type' => 'paragraph',
                        'content' => [['type' => 'text', 'text' => 'বুলেট']],
                    ]],
                ]],
            ],
            [
                'type' => 'orderedList',
                'attrs' => ['start' => 3],
                'content' => [[
                    'type' => 'listItem',
                    'content' => [[
                        'type' => 'paragraph',
                        'content' => [['type' => 'text', 'text' => 'ক্রম']],
                    ]],
                ]],
            ],
            [
                'type' => 'blockquote',
                'content' => [[
                    'type' => 'paragraph',
                    'content' => [['type' => 'text', 'text' => 'উদ্ধৃতি']],
                ]],
            ],
            [
                'type' => 'paragraph',
                'content' => [
                    ['type' => 'text', 'text' => 'প্রথম'],
                    ['type' => 'hardBreak'],
                    ['type' => 'text', 'text' => 'দ্বিতীয়'],
                ],
            ],
        ],
    ];

    $article = app(PostArticle::class)->handle($actor, $data)->refresh();

    expect($article->body)->toEqual($data['body'])
        ->and($article->body_plain_text)->toBe("শিরোনাম\nবুলেট\nক্রম\nউদ্ধৃতি\nপ্রথম\nদ্বিতীয়");
});

it('routes validated direct posts through the direct-posting action', function (): void {
    Event::fake([ArticlePublished::class]);
    $actor = directPostingStaff();
    $category = Category::factory()->create();
    $contributor = Contributor::factory()->create();

    $this->actingAs($actor)
        ->post(route('admin.articles.direct.store'), directArticleData($category, $contributor))
        ->assertRedirect(route('admin.articles.index'))
        ->assertSessionHas('success', 'সংবাদটি প্রকাশিত হয়েছে।');

    expect(Article::query()->where('status', ArticleStatus::Published->value)->count())->toBe(1)
        ->and(Schema::hasTable('article_workflows'))->toBeFalse();
});

it('accepts an empty byline on validated direct posts', function (): void {
    $actor = directPostingStaff();
    $category = Category::factory()->create();
    $data = directArticleData($category, Contributor::factory()->create());
    $data['authors'] = [];

    $this->actingAs($actor)
        ->post(route('admin.articles.direct.store'), $data)
        ->assertRedirect(route('admin.articles.index'));

    $withoutAuthors = directArticleData($category, Contributor::factory()->create());
    unset($withoutAuthors['authors']);
    $withoutAuthors['slug'] = 'article-without-authors';

    $this->post(route('admin.articles.direct.store'), $withoutAuthors)
        ->assertRedirect(route('admin.articles.index'));

    expect(Article::query()->count())->toBe(2)
        ->and(Article::query()->where('slug', 'protyokkho-prokash-songbad')->sole()->authors()->count())
        ->toBe(0)
        ->and(Article::query()->where('slug', 'article-without-authors')->sole()->authors()->count())
        ->toBe(0);
});

it('accepts image and video attachments but rejects document attachments', function (): void {
    $actor = directPostingStaff();
    $category = Category::factory()->create();
    $contributor = Contributor::factory()->create();
    $video = Media::factory()->create(['media_type' => MediaType::Video]);
    $data = directArticleData($category, $contributor);
    $data['attached_media'] = [[
        'media_id' => $video->getKey(),
        'external_video_id' => null,
        'order' => 0,
        'caption_override' => null,
    ]];

    $this->actingAs($actor)
        ->post(route('admin.articles.direct.store'), $data)
        ->assertRedirect(route('admin.articles.index'));

    expect(Article::query()->firstOrFail()->media()->whereKey($video->getKey())->exists())
        ->toBeTrue();

    $document = Media::factory()->create(['media_type' => MediaType::Document]);
    $data['slug'] = 'document-attachment-is-rejected';
    $data['attached_media'][0]['media_id'] = $document->getKey();

    $this->post(route('admin.articles.direct.store'), $data)
        ->assertSessionHasErrors('attached_media.0.media_id');
});

it('clears existing byline pivots when an article is updated without authors', function (): void {
    $actor = directPostingStaff();
    $category = Category::factory()->create();
    $contributor = Contributor::factory()->create();
    $article = app(PostArticle::class)->handle(
        $actor,
        directArticleData($category, $contributor),
    );
    $data = directArticleData($category, $contributor);
    $data['authors'] = [];

    $updated = app(UpdateArticle::class)->handle($article, $actor, $data);

    expect($updated->authors()->count())->toBe(0);
});

it('serves direct article edit and show pages from live content without revisions', function (): void {
    $actor = directPostingStaff();
    $this->actingAs($actor);
    $category = Category::factory()->create();
    $contributor = Contributor::factory()->create();
    $article = app(PostArticle::class)->handle(
        $actor,
        directArticleData($category, $contributor),
    );

    $this->get(route('admin.articles.edit', $article))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/articles/edit')
            ->where('defaults.title', $article->title)
            ->where('defaults.primary_category_id', (string) $category->getKey()));

    $this->get(route('admin.articles.show', $article))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/articles/show')
            ->where('article.status', ArticleStatus::Published->value)
            ->where('content.title', $article->title)
            ->where('content.categories_snapshot.0.id', $category->getKey()));
});

it('returns public URLs for featured media variants in the admin article editor', function (): void {
    $actor = directPostingStaff();
    $this->actingAs($actor);
    $category = Category::factory()->create();
    $media = Media::factory()->create([
        'variants' => [
            '320' => '2026/12/featured-320.webp',
            '1600' => '2026/12/featured-1600.webp',
        ],
    ]);
    $article = Article::factory()->create([
        'author_id' => $actor->getKey(),
        'category_id' => $category->getKey(),
        'featured_media_id' => $media->getKey(),
        'status' => ArticleStatus::Published,
    ]);

    $this->get(route('admin.articles.edit', $article))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/articles/edit')
            ->where('featuredMedia.variants', $media->variantUrls()));

    expect($media->variantUrls())->toHaveCount(2);
    foreach ($media->variantUrls() as $url) {
        expect($url)->toMatch('/^(\/|https?:\/\/)/');
    }
});

it('returns an empty featured variants array when media has null or empty variants', function (): void {
    $actor = directPostingStaff();
    $this->actingAs($actor);
    $category = Category::factory()->create();

    foreach ([null, []] as $variants) {
        $media = Media::factory()->create(['variants' => $variants]);
        $article = Article::factory()->create([
            'author_id' => $actor->getKey(),
            'category_id' => $category->getKey(),
            'featured_media_id' => $media->getKey(),
            'status' => ArticleStatus::Published,
        ]);

        $this->get(route('admin.articles.edit', $article))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('admin/articles/edit')
                ->where('featuredMedia.variants', []));
    }
});

it('does not require featured image or variant files to exist on disk for the editor response', function (): void {
    Storage::fake('media');
    $actor = directPostingStaff();
    $this->actingAs($actor);
    $category = Category::factory()->create();
    $media = Media::factory()->create([
        'storage_path' => 'missing/original.webp',
        'variants' => ['1600' => 'missing/variant-1600.webp'],
    ]);
    $article = Article::factory()->create([
        'author_id' => $actor->getKey(),
        'category_id' => $category->getKey(),
        'featured_media_id' => $media->getKey(),
        'status' => ArticleStatus::Published,
    ]);

    expect(Storage::disk('media')->exists($media->storage_path))->toBeFalse()
        ->and(Storage::disk('media')->exists('missing/variant-1600.webp'))->toBeFalse();

    $this->get(route('admin.articles.edit', $article))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/articles/edit')
            ->where('featuredMedia.variants.1600', $media->urlForPath('missing/variant-1600.webp')));
});

it('schedules in Dhaka time and publishes due articles without replacing the public date', function (): void {
    Event::fake([ArticlePublished::class]);
    $now = CarbonImmutable::parse('2026-12-13 12:00:00', 'UTC');
    Carbon::setTestNow($now);
    $actor = directPostingStaff();
    $this->actingAs($actor);
    $category = Category::factory()->create();
    $contributor = Contributor::factory()->create();
    $data = directArticleData($category, $contributor, ArticleStatus::Scheduled->value);
    $data['published_at'] = $now->setTimezone('Asia/Dhaka')->subDay()->format('Y-m-d\TH:i');
    $data['go_live_at'] = $now->setTimezone('Asia/Dhaka')->addHour()->format('Y-m-d\TH:i');

    $article = app(PostArticle::class)->handle($actor, $data);
    $scheduledGoLiveAt = $article->go_live_at;

    expect($article->status)->toBe(ArticleStatus::Scheduled)
        ->and(Article::query()->publicVisible()->whereKey($article->getKey())->exists())->toBeFalse()
        ->and($article->published_at?->toDateTimeString())->toBe($now->subDay()->toDateTimeString());

    Carbon::setTestNow($now->addHours(2));
    expect(app(PublishDueArticles::class)->handle())->toBe(1);

    $published = $article->refresh();
    expect($published->status)->toBe(ArticleStatus::Published)
        ->and($published->published_at?->toDateTimeString())->toBe($now->subDay()->toDateTimeString())
        ->and($published->go_live_at?->toDateTimeString())->toBe($scheduledGoLiveAt?->toDateTimeString())
        ->and(Article::query()->publicVisible()->whereKey($article->getKey())->exists())->toBeTrue();

    Event::assertDispatched(ArticlePublished::class);
});

it('updates live content directly and changes content_updated_at only for real changes', function (): void {
    Event::fake([ArticlePublished::class]);
    $now = CarbonImmutable::parse('2026-12-13 12:00:00', 'UTC');
    Carbon::setTestNow($now);
    $actor = directPostingStaff();
    $this->actingAs($actor);
    $category = Category::factory()->create();
    $contributor = Contributor::factory()->create();
    $data = directArticleData($category, $contributor);
    $article = app(PostArticle::class)->handle($actor, $data);

    Carbon::setTestNow($now->addMinute());
    $data['title'] = 'সংবাদটি সরাসরি হালনাগাদ';
    $updated = app(UpdateArticle::class)->handle($article, $actor, $data);
    $contentUpdatedAt = $updated->content_updated_at;

    expect($updated->title)->toBe('সংবাদটি সরাসরি হালনাগাদ')
        ->and($contentUpdatedAt?->toDateTimeString())->toBe($now->addMinute()->toDateTimeString())
        ->and($updated->body_plain_text)->toBe('সংবাদের মূল লেখা');

    Carbon::setTestNow($now->addHour());
    $unchanged = app(UpdateArticle::class)->handle($updated, $actor, $data);

    expect($unchanged->content_updated_at?->toDateTimeString())->toBe($contentUpdatedAt?->toDateTimeString());
});

it('reposts an archived article directly into a target status', function (): void {
    Event::fake([ArticlePublished::class]);
    $actor = directPostingStaff();
    $this->actingAs($actor);
    $category = Category::factory()->create();
    $contributor = Contributor::factory()->create();
    $data = directArticleData($category, $contributor);
    $article = app(PostArticle::class)->handle($actor, $data);
    $originalPublicDate = $article->published_at;
    $article->forceFill(['status' => ArticleStatus::Archived])->save();
    $data['title'] = 'সংবাদটি পুনরায় পোস্ট';

    $reposted = app(PostArchivedArticle::class)->handle($article, $actor, $data);

    expect($reposted->status)->toBe(ArticleStatus::Published)
        ->and($reposted->title)->toBe('সংবাদটি পুনরায় পোস্ট')
        ->and($reposted->published_at?->toDateTimeString())->toBe($originalPublicDate?->toDateTimeString());
});

it('rejects scheduling at or before the current time', function (): void {
    $now = CarbonImmutable::parse('2026-12-13 12:00:00', 'UTC');
    Carbon::setTestNow($now);
    $actor = directPostingStaff();
    $category = Category::factory()->create();
    $contributor = Contributor::factory()->create();
    $data = directArticleData($category, $contributor, ArticleStatus::Scheduled->value);
    $data['go_live_at'] = $now->setTimezone('Asia/Dhaka')->format('Y-m-d\TH:i');

    expect(fn () => app(PostArticle::class)->handle($actor, $data))
        ->toThrow(ValidationException::class);

    expect(Article::query()->count())->toBe(0);
});
