<?php

use App\Domains\Analytics\Models\ArticleView;
use App\Domains\Contributors\Models\Contributor;
use App\Domains\Editorial\Actions\ApproveRevision;
use App\Domains\Editorial\Actions\ClaimArticle;
use App\Domains\Editorial\Actions\RejectRevision;
use App\Domains\Editorial\Actions\ReleaseClaim;
use App\Domains\Editorial\Actions\RequestRevision;
use App\Domains\Editorial\Actions\SubmitRevision;
use App\Domains\Editorial\Models\Article;
use App\Domains\Engagement\Models\Comment;
use App\Domains\Identity\Models\Permission;
use App\Domains\Identity\Models\Role;
use App\Domains\Identity\Models\User;
use App\Domains\Notifications\Actions\NotifyCommentModerators;
use App\Domains\Notifications\Actions\NotifyOverdueReviews;
use App\Domains\Notifications\ArticleSubmitted;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\SiteSettingSeeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

beforeEach(function (): void {
    $this->seed([
        PermissionSeeder::class,
        SiteSettingSeeder::class,
    ]);
});

/**
 * @param  list<string>  $permissions
 */
function notificationDashboardUser(array $permissions): User
{
    $role = Role::query()->create([
        'name' => 'notification-'.Str::lower(Str::random(12)),
        'display_name' => 'Notification test role',
        'is_system' => false,
    ]);
    $role->permissions()->sync(
        Permission::query()->whereIn('name', $permissions)->pluck('id')->all(),
    );

    $user = User::factory()->create();
    $user->roles()->attach($role, ['assigned_at' => now()]);

    return $user;
}

function notificationWorkflowArticle(User $author): Article
{
    $article = Article::factory()->create(['author_id' => $author->getKey()]);
    $contributor = Contributor::factory()->create();
    $category = $article->category;
    $revision = $article->currentVersion;
    $revision->fill([
        'slug' => $article->slug,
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
    ])->save();

    return $article->refresh();
}

test('workflow notifications go to the relevant reporters, editors, and publishers', function (): void {
    $author = notificationDashboardUser(['articles.submit', 'articles.edit_own']);
    $firstEditor = notificationDashboardUser(['articles.claim']);
    $reviewer = notificationDashboardUser(['articles.claim', 'articles.review', 'articles.approve']);
    $publisher = notificationDashboardUser(['articles.publish']);
    $article = notificationWorkflowArticle($author);

    $submitted = app(SubmitRevision::class)->handle($article, $author);

    expect(DB::table('notifications')
        ->where('notifiable_id', $firstEditor->getKey())
        ->where('data->action', 'article_submitted')
        ->exists())->toBeTrue()
        ->and(DB::table('notifications')
            ->where('notifiable_id', $author->getKey())
            ->where('data->action', 'article_submitted')
            ->exists())->toBeFalse();

    $claimed = app(ClaimArticle::class)->handle($submitted, $firstEditor);
    expect(DB::table('notifications')
        ->where('notifiable_id', $author->getKey())
        ->where('data->action', 'article_claimed')
        ->exists())->toBeTrue();

    $released = app(ReleaseClaim::class)->handle($claimed, $firstEditor);
    $reviewClaimed = app(ClaimArticle::class)->handle($released, $reviewer);
    $returned = app(RequestRevision::class)->handle($reviewClaimed, $reviewer, 'আরও তথ্য যোগ করুন');

    $revisionNotice = DB::table('notifications')
        ->where('notifiable_id', $author->getKey())
        ->where('data->action', 'revision_requested')
        ->first();

    expect($revisionNotice)->not->toBeNull()
        ->and(json_decode($revisionNotice->data, true)['remarks'])->toBe('আরও তথ্য যোগ করুন');

    $resubmitted = app(SubmitRevision::class)->handle($returned, $author);
    $claimedAgain = app(ClaimArticle::class)->handle($resubmitted, $reviewer);
    app(ApproveRevision::class)->handle($claimedAgain, $reviewer);

    expect(DB::table('notifications')
        ->where('notifiable_id', $author->getKey())
        ->where('data->action', 'article_approved')
        ->exists())->toBeTrue()
        ->and(DB::table('notifications')
            ->where('notifiable_id', $publisher->getKey())
            ->where('data->action', 'article_approved')
            ->exists())->toBeTrue()
        ->and(DB::table('notifications')
            ->where('notifiable_id', $reviewer->getKey())
            ->where('data->action', 'article_approved')
            ->exists())->toBeFalse();
});

test('rejections notify the author but not the rejecting editor', function (): void {
    $author = notificationDashboardUser(['articles.submit', 'articles.edit_own']);
    $reviewer = notificationDashboardUser(['articles.claim', 'articles.approve']);
    $article = notificationWorkflowArticle($author);
    $submitted = app(SubmitRevision::class)->handle($article, $author);
    $claimed = app(ClaimArticle::class)->handle($submitted, $reviewer);

    app(RejectRevision::class)->handle($claimed, $reviewer, 'তথ্য যাচাই করা যায়নি');

    expect(DB::table('notifications')
        ->where('notifiable_id', $author->getKey())
        ->where('data->action', 'article_rejected')
        ->exists())->toBeTrue()
        ->and(DB::table('notifications')
            ->where('notifiable_id', $reviewer->getKey())
            ->where('data->action', 'article_rejected')
            ->exists())->toBeFalse();
});

test('dashboard includes only widgets permitted to the current staff user', function (): void {
    $reporter = notificationDashboardUser(['articles.create', 'articles.edit_own']);
    Article::factory()->create(['author_id' => $reporter->getKey()]);

    $this->actingAs($reporter)
        ->get(route('admin.dashboard'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('admin/dashboard')
            ->where('widgets', [
                'my_articles' => ['drafts' => 1, 'returned' => 0],
            ]));

    $analyst = notificationDashboardUser(['analytics.view']);
    $article = Article::factory()->create([
        'author_id' => $analyst->getKey(),
        'title' => 'সংবাদে পাঠকসংখ্যা',
    ]);
    ArticleView::query()->create([
        'article_id' => $article->getKey(),
        'viewed_at' => now(),
        'visitor_hash' => hash('sha256', 'dashboard-test'),
        'device_type' => 'desktop',
    ]);

    $this->actingAs($analyst)
        ->get(route('admin.dashboard'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('widgets.top_articles.articles.0.title', 'সংবাদে পাঠকসংখ্যা')
            ->where('widgets.top_articles.articles.0.views', 1));
});

test('staff can read only their own notifications', function (): void {
    $owner = User::factory()->create();
    $other = User::factory()->create();
    $owner->notify(new ArticleSubmitted([
        'article_id' => 12,
        'article_title' => 'Test article',
    ]));
    $notification = $owner->notifications()->firstOrFail();

    $this->actingAs($owner)
        ->post(route('admin.notifications.read', $notification->getKey()))
        ->assertRedirect();

    expect($notification->fresh()->read_at)->not->toBeNull();

    $this->actingAs($other)
        ->post(route('admin.notifications.read', $notification->getKey()))
        ->assertNotFound();
});

test('database notifications are translated using each staff member locale', function (): void {
    $user = User::factory()->create(['ui_locale' => 'en']);
    $user->notify(new ArticleSubmitted([
        'article_id' => 12,
        'article_title' => 'Test headline',
    ]));
    $notification = $user->notifications()->firstOrFail();

    $storedData = $notification->data;

    expect($storedData['translations']['title'])
        ->toBe('admin.notifications.article_submitted.title')
        ->and($storedData['translation_params']['article'])->toBe('Test headline');

    $this->actingAs($user)
        ->get(route('admin.notifications.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('notificationFeed.unread_count', 1)
            ->where('notificationFeed.latest.0.id', (string) $notification->getKey())
            ->where('notifications.data.0.title', 'A new article was submitted for review')
            ->where('notifications.data.0.message', '“Test headline” is awaiting review.'));
});

test('notification summary endpoint returns the current bell data as JSON', function (): void {
    $user = User::factory()->create();
    $user->notify(new ArticleSubmitted([
        'article_id' => 12,
        'article_title' => 'Test headline',
    ]));
    $notification = $user->unreadNotifications()->firstOrFail();

    $this->actingAs($user)
        ->getJson(route('admin.notifications.summary'))
        ->assertOk()
        ->assertJsonPath('unread_count', 1)
        ->assertJsonPath('latest.0.id', (string) $notification->getKey());
});

test('hourly overdue review notices go only to users with reassignment permission', function (): void {
    $author = notificationDashboardUser(['articles.submit', 'articles.edit_own']);
    $editor = notificationDashboardUser(['articles.claim']);
    $seniorEditor = notificationDashboardUser(['articles.reassign']);
    $article = notificationWorkflowArticle($author);
    $submitted = app(SubmitRevision::class)->handle($article, $author);
    $claimed = app(ClaimArticle::class)->handle($submitted, $editor);
    $this->travel(5)->hours();

    expect(app(NotifyOverdueReviews::class)->handle())->toBe(1)
        ->and(DB::table('notifications')
            ->where('notifiable_id', $seniorEditor->getKey())
            ->where('data->action', 'review_overdue')
            ->exists())->toBeTrue()
        ->and(DB::table('notifications')
            ->where('notifiable_id', $editor->getKey())
            ->where('data->action', 'review_overdue')
            ->exists())->toBeFalse()
        ->and($claimed->refresh()->assigned_editor_id)->toBe($editor->getKey());
});

test('comment moderation notices batch new pending comments to moderators', function (): void {
    $moderator = notificationDashboardUser(['comments.moderate']);
    $otherStaff = notificationDashboardUser(['articles.create']);
    Comment::factory()->count(2)->create();

    expect(app(NotifyCommentModerators::class)->handle())->toBe(2)
        ->and(DB::table('notifications')
            ->where('notifiable_id', $moderator->getKey())
            ->where('data->action', 'comments_awaiting_moderation')
            ->exists())->toBeTrue()
        ->and(DB::table('notifications')
            ->where('notifiable_id', $otherStaff->getKey())
            ->where('data->action', 'comments_awaiting_moderation')
            ->exists())->toBeFalse();
});
