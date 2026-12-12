<?php

use App\Domains\Audit\Models\AuditLog;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Models\Article;
use App\Domains\Engagement\Enums\CommentStatus;
use App\Domains\Engagement\Models\Comment;
use App\Domains\Identity\Models\Permission;
use App\Domains\Identity\Models\Role;
use App\Domains\Identity\Models\User;
use App\Domains\Identity\Services\PermissionResolver;
use App\Domains\Notifications\Actions\NotifyCommentModerators;
use App\Domains\Readers\Models\Reader;
use App\Domains\Settings\Models\SiteSetting;
use Database\Seeders\PermissionSeeder;
use Database\Seeders\SiteSettingSeeder;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function (): void {
    $this->seed([PermissionSeeder::class, SiteSettingSeeder::class]);
});

it('shows only approved comments and one approved reply level on public articles', function (): void {
    $article = Article::factory()->create([
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);
    $approved = Comment::factory()->create([
        'article_id' => $article->getKey(),
        'status' => CommentStatus::Approved,
        'body' => 'প্রকাশিত মন্তব্য',
    ]);
    Comment::factory()->create([
        'article_id' => $article->getKey(),
        'parent_id' => $approved->getKey(),
        'status' => CommentStatus::Approved,
        'body' => 'প্রকাশিত উত্তর',
    ]);
    Comment::factory()->create([
        'article_id' => $article->getKey(),
        'status' => CommentStatus::Pending,
        'body' => 'অপেক্ষমাণ মন্তব্য',
    ]);
    Comment::factory()->create([
        'article_id' => $article->getKey(),
        'parent_id' => $approved->getKey(),
        'status' => CommentStatus::Pending,
        'body' => 'অপেক্ষমাণ উত্তর',
    ]);

    $this->get(route('public.articles.show', [
        'id' => $article->getKey(),
        'slug' => $article->slug,
    ]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/article')
            ->where('comments.total', 1)
            ->where('comments.data.0.body', 'প্রকাশিত মন্তব্য')
            ->where('comments.data.0.replies.0.body', 'প্রকাশিত উত্তর')
            ->missing('comments.data.1')
            ->where('comments_enabled', true));
});

it('stores guest and verified-reader comments as pending with exclusive author fields', function (): void {
    $article = Article::factory()->create([
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);

    $this->withServerVariables(['REMOTE_ADDR' => '203.0.113.8'])
        ->post(route('public.comments.store', ['id' => $article->getKey()]), [
            'name' => 'পাঠক',
            'email' => 'reader@example.test',
            'body' => 'অতিথি পাঠকের মন্তব্য',
            'website' => '',
        ])
        ->assertRedirect();

    $guestComment = Comment::query()->where('body', 'অতিথি পাঠকের মন্তব্য')->firstOrFail();
    expect($guestComment->status)->toBe(CommentStatus::Pending)
        ->and($guestComment->guest_name)->toBe('পাঠক')
        ->and($guestComment->guest_email)->toBe('reader@example.test')
        ->and($guestComment->reader_id)->toBeNull()
        ->and($guestComment->ip_hash)->toBe(hash('sha256', '203.0.113.8'.config('app.key')));

    $reader = Reader::factory()->create(['email_verified_at' => now()]);
    $this->actingAs($reader, 'reader')
        ->post(route('public.comments.store', ['id' => $article->getKey()]), [
            'body' => 'যাচাইকৃত পাঠকের মন্তব্য',
            'website' => '',
        ])
        ->assertRedirect();

    $readerComment = Comment::query()->where('body', 'যাচাইকৃত পাঠকের মন্তব্য')->firstOrFail();
    expect($readerComment->status)->toBe(CommentStatus::Pending)
        ->and($readerComment->reader_id)->toBe($reader->getKey())
        ->and($readerComment->guest_name)->toBeNull()
        ->and($readerComment->guest_email)->toBeNull();
});

it('rejects comments when disabled, on closed articles, or from unverified signed-in readers', function (): void {
    $article = Article::factory()->create([
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);
    SiteSetting::query()->where('setting_key', 'comments.enabled')->firstOrFail()
        ->update(['setting_value' => false]);

    $this->get(route('public.articles.show', [
        'id' => $article->getKey(),
        'slug' => $article->slug,
    ]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->where('comments_enabled', false));

    $this->post(route('public.comments.store', ['id' => $article->getKey()]), [
        'name' => 'পাঠক',
        'email' => 'reader@example.test',
        'body' => 'মন্তব্য',
    ])->assertForbidden();

    SiteSetting::query()->where('setting_key', 'comments.enabled')->firstOrFail()
        ->update(['setting_value' => true]);
    $article->update(['allow_comments' => false]);
    $this->get(route('public.articles.show', [
        'id' => $article->getKey(),
        'slug' => $article->slug,
    ]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->where('comments_enabled', false));

    $this->post(route('public.comments.store', ['id' => $article->getKey()]), [
        'name' => 'পাঠক',
        'email' => 'reader@example.test',
        'body' => 'মন্তব্য',
    ])->assertForbidden();

    $article->update(['allow_comments' => true]);
    $unverifiedReader = Reader::factory()->create(['email_verified_at' => null]);
    $this->actingAs($unverifiedReader, 'reader')
        ->post(route('public.comments.store', ['id' => $article->getKey()]), [
            'body' => 'যাচাই হয়নি',
            'name' => 'পাঠক',
            'email' => $unverifiedReader->email,
        ])
        ->assertForbidden();

    expect(Comment::query()->count())->toBe(0);
});

it('limits public comment submissions to five requests per minute per IP', function (): void {
    $article = Article::factory()->create([
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);
    RateLimiter::clear('comments|203.0.113.99');

    foreach (range(1, 5) as $number) {
        $this->withServerVariables(['REMOTE_ADDR' => '203.0.113.99'])
            ->post(route('public.comments.store', ['id' => $article->getKey()]), [
                'name' => 'পাঠক',
                'email' => 'reader@example.test',
                'body' => "মন্তব্য {$number}",
            ])
            ->assertRedirect();
    }

    $this->withServerVariables(['REMOTE_ADDR' => '203.0.113.99'])
        ->post(route('public.comments.store', ['id' => $article->getKey()]), [
            'name' => 'পাঠক',
            'email' => 'reader@example.test',
            'body' => 'ষষ্ঠ মন্তব্য',
        ])
        ->assertTooManyRequests();
});

it('allows replies only to approved top-level comments from the same article', function (): void {
    $article = Article::factory()->create([
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);
    $otherArticle = Article::factory()->create([
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);
    $approved = Comment::factory()->create([
        'article_id' => $article->getKey(),
        'status' => CommentStatus::Approved,
    ]);
    $pending = Comment::factory()->create([
        'article_id' => $article->getKey(),
        'status' => CommentStatus::Pending,
    ]);
    $other = Comment::factory()->create([
        'article_id' => $otherArticle->getKey(),
        'status' => CommentStatus::Approved,
    ]);

    $payload = ['name' => 'পাঠক', 'email' => 'reader@example.test', 'body' => 'উত্তর'];
    $this->post(route('public.comments.store', ['id' => $article->getKey()]), [
        ...$payload,
        'parent_id' => $approved->getKey(),
    ])->assertRedirect();

    $reply = Comment::query()->where('body', 'উত্তর')->firstOrFail();
    expect($reply->parent_id)->toBe($approved->getKey())
        ->and($reply->status)->toBe(CommentStatus::Pending);

    $this->post(route('public.comments.store', ['id' => $article->getKey()]), [
        ...$payload,
        'parent_id' => $pending->getKey(),
    ])->assertSessionHasErrors('parent_id');
    $this->post(route('public.comments.store', ['id' => $article->getKey()]), [
        ...$payload,
        'parent_id' => $other->getKey(),
    ])->assertSessionHasErrors('parent_id');
    $this->post(route('public.comments.store', ['id' => $article->getKey()]), [
        ...$payload,
        'parent_id' => $reply->getKey(),
    ])->assertSessionHasErrors('parent_id');
});

it('moderates comments only for authorized staff and audits single and bulk updates', function (): void {
    $moderator = commentTestModerator();
    $article = Article::factory()->create();
    $comment = Comment::factory()->create(['article_id' => $article->getKey()]);
    $bulkComments = Comment::factory()->count(2)->create(['article_id' => $article->getKey()]);

    $unauthorized = User::factory()->create();
    app(PermissionResolver::class)->forgetForUser($unauthorized);
    expect($unauthorized->hasPermission('comments.moderate'))->toBeFalse();
    $this->actingAs($unauthorized)
        ->get(route('admin.comments.index'))
        ->assertForbidden();

    $this->actingAs($moderator)
        ->get(route('admin.comments.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/comments/index')
            ->where('filters.status', 'pending')
            ->where('comments.total', 3));

    $this->patch(route('admin.comments.update', ['comment' => $comment->getKey()]), [
        'status' => 'approved',
        'note' => 'যাচাই করা হয়েছে',
    ])->assertRedirect();

    $this->post(route('admin.comments.bulk'), [
        'comment_ids' => $bulkComments->modelKeys(),
        'status' => 'spam',
        'note' => 'স্প্যাম',
    ])->assertRedirect();

    $comment->refresh();
    expect($comment->status)->toBe(CommentStatus::Approved)
        ->and($comment->moderated_by)->toBe($moderator->getKey())
        ->and($comment->moderation_note)->toBe('যাচাই করা হয়েছে')
        ->and($comment->moderated_at)->not->toBeNull()
        ->and($bulkComments->every(
            static fn (Comment $bulkComment): bool => $bulkComment->fresh()->status === CommentStatus::Spam,
        ))->toBeTrue()
        ->and(AuditLog::query()->where('action', 'comment.moderated')->count())->toBe(3)
        ->and(AuditLog::query()->where('action', 'comment.moderated')->firstOrFail()->user_id)
        ->toBe($moderator->getKey());

    app(PermissionResolver::class)->forgetForUser($moderator);
    app(PermissionResolver::class)->forgetForUser($unauthorized);
});

it('batches notifications to staff with comment moderation permission', function (): void {
    $moderator = commentTestModerator();
    Comment::factory()->count(2)->create([
        'status' => CommentStatus::Pending,
        'created_at' => now()->subMinute(),
    ]);

    expect(app(NotifyCommentModerators::class)->handle())->toBe(2)
        ->and($moderator->notifications()->count())->toBe(1)
        ->and($moderator->notifications()->firstOrFail()->data['comment_count'])->toBe(2)
        ->and($moderator->notifications()->firstOrFail()->data['url'])
        ->toBe(route('admin.comments.index', [], false));
});

function commentTestModerator(): User
{
    $role = Role::query()->create([
        'name' => 'comment-moderator-'.Str::lower(Str::random(10)),
        'display_name' => 'Comment moderator',
        'is_system' => false,
    ]);
    $permission = Permission::query()->where('name', 'comments.moderate')->firstOrFail();
    $role->permissions()->attach($permission);
    $moderator = User::factory()->create();
    $moderator->roles()->attach($role, ['assigned_at' => now()]);
    app(PermissionResolver::class)->forgetForUser($moderator);

    return $moderator;
}
