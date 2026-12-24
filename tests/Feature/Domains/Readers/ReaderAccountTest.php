<?php

use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Models\User;
use App\Domains\Readers\Models\Reader;
use App\Domains\Readers\Notifications\ReaderVerifyEmail;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\URL;
use Inertia\Testing\AssertableInertia as Assert;

it('registers readers on their own guard and sends a verification notification', function (): void {
    Notification::fake();

    $this->get(route('reader.register'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('reader/register'));

    $this->post(route('reader.register.store'), [
        'name' => 'পাঠক',
        'email' => 'reader@example.test',
        'password' => 'Strong-password-123!',
        'password_confirmation' => 'Strong-password-123!',
    ])->assertRedirect(route('reader.verification.notice', absolute: false));

    $reader = Reader::query()->where('email', 'reader@example.test')->firstOrFail();

    $this->assertAuthenticatedAs($reader, 'reader');
    $this->assertGuest('web');
    Notification::assertSentTo($reader, ReaderVerifyEmail::class);
});

it('keeps staff and reader sessions independent, including reader logout', function (): void {
    $staff = User::factory()->create();
    $reader = Reader::factory()->create(['email' => $staff->email]);

    $this->actingAs($staff, 'web')
        ->post(route('reader.login.store'), [
            'email' => $reader->email,
            'password' => 'password',
        ])
        ->assertRedirect(route('reader.account', absolute: false));

    $this->assertAuthenticatedAs($staff, 'web');
    $this->assertAuthenticatedAs($reader, 'reader');

    $this->post(route('reader.logout'))
        ->assertRedirect(route('public.home', absolute: false));

    $this->assertAuthenticatedAs($staff, 'web');
    $this->assertGuest('reader');
});

it('does not authenticate a reader through the staff login endpoint', function (): void {
    $reader = Reader::factory()->create();

    $this->post(route('login.store'), [
        'login' => $reader->email,
        'password' => 'password',
    ])->assertSessionHasErrors('login');

    $this->assertGuest('web');
    $this->assertGuest('reader');
});

it('verifies a reader through a signed email link', function (): void {
    $reader = Reader::factory()->unverified()->create();
    $verificationUrl = URL::temporarySignedRoute(
        'reader.verification.verify',
        now()->addHour(),
        [
            'id' => $reader->getKey(),
            'hash' => sha1($reader->getEmailForVerification()),
        ],
    );

    $this->get($verificationUrl)
        ->assertRedirect(route('reader.login', absolute: false));

    expect($reader->fresh()->hasVerifiedEmail())->toBeTrue();
});

it('requires email verification before reader profile and bookmarks pages', function (): void {
    $reader = Reader::factory()->unverified()->create();

    $this->actingAs($reader, 'reader')
        ->get(route('reader.account'))
        ->assertRedirect(route('reader.verification.notice', absolute: false));

    $this->actingAs($reader, 'reader')
        ->get(route('reader.bookmarks.index'))
        ->assertRedirect(route('reader.verification.notice', absolute: false));
});

it('reader profiles expose no avatar fields or relations', function (): void {
    $reader = Reader::factory()->create();

    expect(method_exists($reader, 'avatar'))->toBeFalse()
        ->and($reader->isFillable('avatar_media_id'))->toBeFalse();

    $this->actingAs($reader, 'reader')
        ->get(route('reader.account'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->missing('reader.avatar_media_id')
            ->missing('reader.avatar_url'));
});

it('updates reader profile fields and requires the current password for password changes', function (): void {
    $reader = Reader::factory()->create();

    $this->actingAs($reader, 'reader')
        ->patch(route('reader.account.update'), [
            'name' => 'হালনাগাদ পাঠক',
            'phone' => '01700000000',
        ])
        ->assertRedirect();

    expect($reader->fresh()->name)->toBe('হালনাগাদ পাঠক')
        ->and($reader->fresh()->phone)->toBe('01700000000');

    $this->put(route('reader.account.password.update'), [
        'current_password' => 'password',
        'password' => 'Changed-password-123!',
        'password_confirmation' => 'Changed-password-123!',
    ])->assertRedirect();

    expect(Hash::check('Changed-password-123!', $reader->fresh()->password_hash))->toBeTrue();
});

it('requires email verification before a reader can bookmark an article', function (): void {
    $reader = Reader::factory()->unverified()->create();
    $article = Article::factory()->create([
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);

    $this->actingAs($reader, 'reader')
        ->post(route('public.bookmarks.store', ['id' => $article->getKey()]))
        ->assertRedirect(route('reader.verification.notice', absolute: false));

    $this->assertDatabaseMissing('bookmarks', [
        'reader_id' => $reader->getKey(),
        'article_id' => $article->getKey(),
    ]);
});

it('creates one bookmark when repeated and allows the reader to remove it', function (): void {
    $reader = Reader::factory()->create();
    $article = Article::factory()->create([
        'status' => ArticleStatus::Published,
        'published_at' => now(),
    ]);
    $url = route('public.bookmarks.store', ['id' => $article->getKey()]);

    $this->actingAs($reader, 'reader')->post($url)->assertRedirect();
    $this->post($url)->assertRedirect();

    $this->assertDatabaseCount('bookmarks', 1);
    $this->get(route('public.articles.show', [
        'id' => $article->getKey(),
        'slug' => $article->slug,
    ]))->assertInertia(fn (Assert $page) => $page->where('article.is_bookmarked', true));

    $this->delete(route('public.bookmarks.destroy', ['id' => $article->getKey()]))
        ->assertRedirect();
    $this->assertDatabaseMissing('bookmarks', [
        'reader_id' => $reader->getKey(),
        'article_id' => $article->getKey(),
    ]);
    $this->get(route('public.articles.show', [
        'id' => $article->getKey(),
        'slug' => $article->slug,
    ]))->assertInertia(fn (Assert $page) => $page->where('article.is_bookmarked', false));
});

it('shares reader identity with public and account pages', function (): void {
    $reader = Reader::factory()->create();

    $this->actingAs($reader, 'reader')
        ->get(route('reader.account'))
        ->assertOk()
        ->assertHeader('Cache-Control', 'max-age=0, no-store, private')
        ->assertInertia(fn (Assert $page) => $page
            ->component('reader/profile')
            ->where('reader.email', $reader->email)
            ->where('reader.email_verified', true)
            ->where('reader.id', $reader->getKey()));

    $this->get(route('public.home'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->where('reader.id', $reader->getKey())
            ->where('reader.email_verified', true));
});
