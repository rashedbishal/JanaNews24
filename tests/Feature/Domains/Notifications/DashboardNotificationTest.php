<?php

use App\Domains\Analytics\Models\ArticleView;
use App\Domains\Editorial\Models\Article;
use App\Domains\Engagement\Models\Comment;
use App\Domains\Identity\Enums\AdminPermission;
use App\Domains\Identity\Models\User;
use App\Domains\Notifications\Actions\NotifyCommentModerators;
use App\Domains\Notifications\ArticleSubmitted;
use Database\Seeders\SiteSettingSeeder;
use Illuminate\Support\Facades\DB;

beforeEach(function (): void {
    $this->seed(SiteSettingSeeder::class);
});

function notificationDashboardUser(): User
{
    return User::factory()->create();
}

test('dashboard includes widgets only for the staff permissions granted', function (): void {
    $reporter = notificationDashboardUser();
    DB::table('user_permissions')->insert([
        ['user_id' => $reporter->getKey(), 'permission' => AdminPermission::ArticlesView->value, 'created_at' => now()],
        ['user_id' => $reporter->getKey(), 'permission' => AdminPermission::AnalyticsView->value, 'created_at' => now()],
    ]);
    Article::factory()->create(['author_id' => $reporter->getKey()]);

    $this->actingAs($reporter)
        ->get(route('admin.dashboard'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('admin/dashboard')
            ->where('widgets.direct_posting.counts.archived', 1)
            ->has('widgets.direct_posting.recent_articles')
            ->has('widgets.top_articles'));

    $analyst = notificationDashboardUser();
    DB::table('user_permissions')->insert([
        'user_id' => $analyst->getKey(),
        'permission' => AdminPermission::AnalyticsView->value,
        'created_at' => now(),
    ]);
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
            ->where('widgets.top_articles.articles.0.views', 1)
            ->missing('widgets.direct_posting')
            ->missing('widgets.comments_pending'));

    $unprivileged = notificationDashboardUser();
    $this->actingAs($unprivileged)
        ->get(route('admin.dashboard'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('widgets', [])
            ->component('admin/dashboard'));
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
            ->where('notificationFeed.latest.0.type', 'article_submitted')
            ->where('notificationFeed.latest.0.created_at', $notification->created_at->toIso8601String())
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
        ->assertJsonPath('latest.0.id', (string) $notification->getKey())
        ->assertJsonPath('latest.0.type', 'article_submitted')
        ->assertJsonPath('latest.0.created_at', $notification->created_at->toIso8601String());
});

test('comment moderation notices batch new pending comments to moderators', function (): void {
    $moderator = grantAdminPermissions(
        notificationDashboardUser(),
        AdminPermission::CommentsModerate,
    );
    $otherStaff = notificationDashboardUser();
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

test('a notification leads to its page, in the bell and on the notifications page', function (): void {
    $user = User::factory()->create(['ui_locale' => 'en']);
    $user->notify(new ArticleSubmitted([
        'article_id' => 12,
        'article_title' => 'Test headline',
    ]));

    $this->actingAs($user)
        ->get(route('admin.notifications.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('notificationFeed.latest.0.url', '/admin/articles/12')
            ->where('notificationFeed.latest.0.title', 'A new article was submitted for review')
            ->where('notificationFeed.latest.0.message', '“Test headline” is awaiting review.')
            ->where('notifications.data.0.url', '/admin/articles/12'));
});

test('notifications saved with a full address still lead to the staff page and nowhere else', function (): void {
    $user = User::factory()->create();
    $user->notify(new ArticleSubmitted(['article_id' => 12, 'article_title' => 'Old one']));
    $user->notify(new ArticleSubmitted(['article_id' => 13, 'article_title' => 'Elsewhere']));

    $notifications = $user->notifications()->orderBy('created_at')->orderBy('id')->get();
    $ids = $notifications->pluck('id')->all();
    DB::table('notifications')->where('id', $ids[0])->update(['data->url' => 'http://localhost/admin/articles/12']);
    DB::table('notifications')->where('id', $ids[1])->update(['data->url' => 'https://evil.example/phish']);

    $urls = collect($this->actingAs($user)->getJson(route('admin.notifications.summary'))->json('latest'))
        ->pluck('url', 'id');

    expect($urls[$ids[0]])->toBe('/admin/articles/12')
        ->and($urls[$ids[1]])->toBeNull();
});
