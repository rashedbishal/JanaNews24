<?php

use App\Domains\Audit\Models\AuditLog;
use App\Domains\Engagement\Models\NewsletterSubscriber;
use App\Domains\Engagement\Notifications\NewsletterConfirmation;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;
use Illuminate\Testing\TestResponse;
use Inertia\Testing\AssertableInertia as Assert;

function newsletterTokenSubscriber(array $attributes = []): NewsletterSubscriber
{
    return NewsletterSubscriber::query()->create(array_replace([
        'email' => 'token-reader@example.test',
        'is_active' => false,
        'confirmation_token' => null,
        'unsubscribe_token' => Str::random(64),
        'confirmation_expires_at' => null,
        'confirmed_at' => null,
        'consented_at' => now(),
        'unsubscribed_at' => null,
    ], $attributes));
}

function assertInvalidNewsletterLink(TestResponse $response): void
{
    $response->assertNotFound()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/newsletter-status')
            ->where('state', 'invalid')
            ->where('title', __('newsletter.invalid_link_title'))
            ->where('message', __('newsletter.invalid_link')));
}

it('shows the same generic 404 for expired, unknown and tampered confirmation tokens', function (): void {
    $token = Str::random(64);
    $expiresAt = now()->addDay();
    $subscriber = newsletterTokenSubscriber([
        'email' => 'expired@example.test',
        'confirmation_token' => $token,
        'confirmation_expires_at' => $expiresAt,
    ]);
    $this->travelTo($expiresAt->addSecond());

    $expiredResponse = $this->get(route('public.newsletter.confirm', ['token' => $token]));
    assertInvalidNewsletterLink($expiredResponse);

    $unknownResponse = $this->get(route('public.newsletter.confirm', ['token' => Str::random(64)]));
    assertInvalidNewsletterLink($unknownResponse);

    $tamperedToken = substr($token, 0, -1).($token[-1] === 'A' ? 'B' : 'A');
    $tamperedResponse = $this->get(route('public.newsletter.confirm', ['token' => $tamperedToken]));
    assertInvalidNewsletterLink($tamperedResponse);

    expect($subscriber->fresh()->is_active)->toBeFalse()
        ->and($subscriber->fresh()->confirmation_token)->toBe($token);
});

it('confirms an unexpired subscriber once and rejects reuse of the consumed token', function (): void {
    $token = Str::random(64);
    $subscriber = newsletterTokenSubscriber([
        'email' => 'confirm-once@example.test',
        'confirmation_token' => $token,
        'confirmation_expires_at' => now()->addDay(),
    ]);

    $this->get(route('public.newsletter.confirm', ['token' => $token]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/newsletter-status')
            ->where('state', 'confirmed'));

    $confirmed = $subscriber->fresh();
    expect($confirmed->is_active)->toBeTrue()
        ->and($confirmed->confirmed_at)->not->toBeNull()
        ->and($confirmed->confirmation_token)->toBeNull()
        ->and($confirmed->confirmation_expires_at)->toBeNull();

    assertInvalidNewsletterLink(
        $this->get(route('public.newsletter.confirm', ['token' => $token])),
    );
    expect($subscriber->fresh()->confirmed_at)->toEqual($confirmed->confirmed_at);
});

it('shows already-confirmed success without changing subscriber state', function (): void {
    Notification::fake();
    $token = Str::random(64);
    $subscriber = newsletterTokenSubscriber([
        'email' => 'already-confirmed@example.test',
        'is_active' => true,
        'confirmation_token' => $token,
        'confirmation_expires_at' => now()->addDay(),
        'confirmed_at' => now()->subDay(),
    ]);
    $updatedAt = $subscriber->updated_at;

    $this->get(route('public.newsletter.confirm', ['token' => $token]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/newsletter-status')
            ->where('state', 'already-confirmed')
            ->where('message', __('newsletter.already_confirmed')));

    expect($subscriber->fresh()->confirmation_token)->toBe($token)
        ->and($subscriber->fresh()->updated_at)->toEqual($updatedAt)
        ->and(AuditLog::query()->where('action', 'newsletter.confirmed')->count())->toBe(0);
    Notification::assertNothingSent();
});

it('does not unsubscribe on GET and makes repeated POST unsubscribe idempotent', function (): void {
    Notification::fake();
    $token = Str::random(64);
    $subscriber = newsletterTokenSubscriber([
        'email' => 'unsubscribe-once@example.test',
        'is_active' => true,
        'unsubscribe_token' => $token,
        'confirmed_at' => now(),
    ]);
    $updatedAt = $subscriber->updated_at;
    $unsubscribeUrl = route('public.newsletter.unsubscribe', ['token' => $token]);

    $this->get($unsubscribeUrl)
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/newsletter-status')
            ->where('state', 'confirm-unsubscribe'));

    expect($subscriber->fresh()->is_active)->toBeTrue()
        ->and($subscriber->fresh()->unsubscribed_at)->toBeNull()
        ->and($subscriber->fresh()->updated_at)->toEqual($updatedAt);

    $this->post($unsubscribeUrl)
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/newsletter-status')
            ->where('state', 'unsubscribed'));
    $unsubscribed = $subscriber->fresh();
    expect($unsubscribed->is_active)->toBeFalse()
        ->and($unsubscribed->unsubscribed_at)->not->toBeNull();

    $this->travel(1)->minute();
    $this->post($unsubscribeUrl)
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/newsletter-status')
            ->where('state', 'already-unsubscribed')
            ->where('message', __('newsletter.already_unsubscribed')));
    $this->get($unsubscribeUrl)
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/newsletter-status')
            ->where('state', 'already-unsubscribed')
            ->where('message', __('newsletter.already_unsubscribed')));

    expect($subscriber->fresh()->unsubscribed_at)->toEqual($unsubscribed->unsubscribed_at)
        ->and($subscriber->fresh()->updated_at)->toEqual($unsubscribed->updated_at)
        ->and(AuditLog::query()->where('action', 'newsletter.unsubscribed')->count())->toBe(0);
    Notification::assertNothingSent();
});

it('issues fresh confirmation and unsubscribe tokens when resubscribing', function (): void {
    Notification::fake();
    $oldConfirmationToken = Str::random(64);
    $oldUnsubscribeToken = Str::random(64);
    $subscriber = newsletterTokenSubscriber([
        'email' => 'resubscribe@example.test',
        'is_active' => false,
        'confirmation_token' => $oldConfirmationToken,
        'confirmation_expires_at' => now()->subDays(31),
        'confirmed_at' => now()->subDays(60),
        'unsubscribed_at' => now()->subDays(1),
        'unsubscribe_token' => $oldUnsubscribeToken,
    ]);

    $this->post(route('public.newsletter.subscribe'), [
        'email' => $subscriber->email,
        'consent' => '1',
    ])->assertRedirect();

    $subscriber->refresh();
    expect($subscriber->is_active)->toBeFalse()
        ->and($subscriber->confirmed_at)->toBeNull()
        ->and($subscriber->confirmation_token)->not->toBe($oldConfirmationToken)
        ->and(strlen((string) $subscriber->confirmation_token))->toBeGreaterThanOrEqual(40)
        ->and($subscriber->confirmation_expires_at->isFuture())->toBeTrue()
        ->and($subscriber->unsubscribe_token)->not->toBe($oldUnsubscribeToken)
        ->and($subscriber->unsubscribed_at)->toBeNull();

    assertInvalidNewsletterLink(
        $this->get(route('public.newsletter.confirm', ['token' => $oldConfirmationToken])),
    );
    assertInvalidNewsletterLink(
        $this->get(route('public.newsletter.unsubscribe', ['token' => $oldUnsubscribeToken])),
    );
    Notification::assertSentOnDemand(NewsletterConfirmation::class);
});

it('refreshes the confirmation token and expiration when a pending subscription is resubmitted', function (): void {
    Notification::fake();
    $this->post(route('public.newsletter.subscribe'), [
        'email' => 'resend@example.test',
        'consent' => '1',
    ])->assertRedirect();
    $subscriber = NewsletterSubscriber::query()->sole();
    $firstToken = $subscriber->confirmation_token;

    $this->travel(1)->day();
    $this->post(route('public.newsletter.subscribe'), [
        'email' => $subscriber->email,
        'consent' => '1',
    ])->assertRedirect();

    $subscriber->refresh();
    expect($subscriber->confirmation_token)->not->toBe($firstToken)
        ->and($subscriber->confirmation_expires_at->timestamp)
        ->toBe(now()->addDays(7)->timestamp);
    Notification::assertSentOnDemandTimes(NewsletterConfirmation::class, 2);
});

it('throttles confirmation and both unsubscribe methods', function (): void {
    $confirmIp = '203.0.113.121';
    foreach (range(1, 30) as $_) {
        $this->withServerVariables(['REMOTE_ADDR' => $confirmIp])
            ->get(route('public.newsletter.confirm', ['token' => Str::random(64)]))
            ->assertNotFound();
    }
    $this->withServerVariables(['REMOTE_ADDR' => $confirmIp])
        ->get(route('public.newsletter.confirm', ['token' => Str::random(64)]))
        ->assertTooManyRequests();

    $getIp = '203.0.113.122';
    foreach (range(1, 30) as $_) {
        $this->withServerVariables(['REMOTE_ADDR' => $getIp])
            ->get(route('public.newsletter.unsubscribe', ['token' => Str::random(64)]))
            ->assertNotFound();
    }
    $this->withServerVariables(['REMOTE_ADDR' => $getIp])
        ->get(route('public.newsletter.unsubscribe', ['token' => Str::random(64)]))
        ->assertTooManyRequests();

    $postIp = '203.0.113.123';
    foreach (range(1, 30) as $_) {
        $this->withServerVariables(['REMOTE_ADDR' => $postIp])
            ->post(route('public.newsletter.unsubscribe', ['token' => Str::random(64)]))
            ->assertNotFound();
    }
    $this->withServerVariables(['REMOTE_ADDR' => $postIp])
        ->post(route('public.newsletter.unsubscribe', ['token' => Str::random(64)]))
        ->assertTooManyRequests();
});

it('prunes only unconfirmed subscribers whose expiry exceeded the configured grace period', function (): void {
    $oldPending = newsletterTokenSubscriber([
        'email' => 'old-pending@example.test',
        'confirmation_token' => Str::random(64),
        'confirmation_expires_at' => now()->subDays(31),
    ]);
    $recentPending = newsletterTokenSubscriber([
        'email' => 'recent-pending@example.test',
        'confirmation_token' => Str::random(64),
        'confirmation_expires_at' => now()->subDays(29),
    ]);
    $confirmed = newsletterTokenSubscriber([
        'email' => 'confirmed@example.test',
        'confirmation_expires_at' => now()->subDays(60),
        'confirmed_at' => now()->subDays(61),
        'is_active' => true,
    ]);

    $this->artisan('newsletter:prune-pending')
        ->expectsOutput('Pruned 1 expired pending newsletter subscriber(s).')
        ->assertSuccessful();

    expect(NewsletterSubscriber::query()->whereKey($oldPending->getKey())->exists())->toBeFalse()
        ->and(NewsletterSubscriber::query()->whereKey($recentPending->getKey())->exists())->toBeTrue()
        ->and(NewsletterSubscriber::query()->whereKey($confirmed->getKey())->exists())->toBeTrue();
});

it('backfills confirmation expiration dates for pending legacy subscribers', function (): void {
    $migrationTime = Carbon::parse('2026-12-22 12:00:00');
    $this->travelTo($migrationTime);

    DB::table('newsletter_subscribers')->insert([
        'email' => 'legacy-pending@example.test',
        'is_active' => false,
        'confirmation_token' => Str::random(64),
        'unsubscribe_token' => Str::random(64),
        'confirmed_at' => null,
        'consented_at' => now()->subDays(2),
        'unsubscribed_at' => null,
        'created_at' => now()->subDays(2),
        'updated_at' => now()->subDays(2),
    ]);

    $migration = require base_path(
        'database/migrations/2026_12_22_000001_add_confirmation_expires_at_to_newsletter_subscribers.php',
    );
    $migration->up();

    $expiry = DB::table('newsletter_subscribers')
        ->where('email', 'legacy-pending@example.test')
        ->value('confirmation_expires_at');

    expect(Carbon::parse($expiry)->timestamp)->toBe(now()->addDays(7)->timestamp);

    $migration->up();
    expect(DB::table('newsletter_subscribers')
        ->where('email', 'legacy-pending@example.test')
        ->value('confirmation_expires_at'))->toBe($expiry);
});
