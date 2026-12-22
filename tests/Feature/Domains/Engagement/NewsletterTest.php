<?php

use App\Domains\Engagement\Models\NewsletterSubscriber;
use App\Domains\Engagement\Notifications\NewsletterConfirmation;
use App\Domains\Identity\Enums\AdminPermission;
use App\Domains\Identity\Models\User;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;

it('requires consent and sends double-opt-in confirmation without duplicate subscriber records', function (): void {
    Notification::fake();

    $this->post(route('public.newsletter.subscribe'), [
        'email' => 'Reader@Example.test',
        'name' => 'পাঠক',
    ])->assertSessionHasErrors('consent');

    $this->post(route('public.newsletter.subscribe'), [
        'email' => 'Reader@Example.test',
        'name' => 'পাঠক',
        'consent' => '1',
    ])->assertRedirect();

    $subscriber = NewsletterSubscriber::query()->sole();
    expect($subscriber->email)->toBe('reader@example.test')
        ->and($subscriber->name)->toBe('পাঠক')
        ->and($subscriber->is_active)->toBeFalse()
        ->and($subscriber->consented_at)->not->toBeNull()
        ->and(strlen((string) $subscriber->confirmation_token))->toBeGreaterThanOrEqual(40)
        ->and($subscriber->confirmation_expires_at->timestamp)
        ->toBe(now()->addDays(7)->timestamp);
    Notification::assertSentOnDemandTimes(NewsletterConfirmation::class, 1);
    Notification::assertSentOnDemand(
        NewsletterConfirmation::class,
        function (NewsletterConfirmation $notification, array $channels, object $notifiable) use ($subscriber): bool {
            $mail = $notification->toMail($notifiable);

            return in_array('mail', $channels, true)
                && $mail->actionUrl === route('public.newsletter.confirm', [
                    'token' => $subscriber->confirmation_token,
                ])
                && in_array(route('public.newsletter.unsubscribe', [
                    'token' => $subscriber->unsubscribe_token,
                ]), $mail->outroLines, true);
        },
    );

    $firstConfirmationToken = $subscriber->confirmation_token;
    $this->post(route('public.newsletter.subscribe'), [
        'email' => 'reader@example.test',
        'name' => 'পাঠক',
        'consent' => '1',
    ])->assertRedirect();

    expect(NewsletterSubscriber::query()->count())->toBe(1)
        ->and($subscriber->fresh()->confirmation_token)->not->toBe($firstConfirmationToken);
    Notification::assertSentOnDemandTimes(NewsletterConfirmation::class, 2);
});

it('confirms subscribers and requires a post to unsubscribe before fresh resubscription', function (): void {
    Notification::fake();

    $this->post(route('public.newsletter.subscribe'), [
        'email' => 'reader@example.test',
        'consent' => '1',
    ])->assertRedirect();
    $subscriber = NewsletterSubscriber::query()->sole();
    $confirmationToken = (string) $subscriber->confirmation_token;
    $unsubscribeToken = (string) $subscriber->unsubscribe_token;

    $this->get(route('public.newsletter.confirm', ['token' => $confirmationToken]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/newsletter-status')
            ->where('state', 'confirmed'));
    expect($subscriber->fresh()->is_active)->toBeTrue()
        ->and($subscriber->fresh()->confirmed_at)->not->toBeNull()
        ->and($subscriber->fresh()->confirmation_token)->toBeNull()
        ->and($subscriber->fresh()->confirmation_expires_at)->toBeNull();

    $this->get(route('public.newsletter.unsubscribe', ['token' => $unsubscribeToken]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/newsletter-status')
            ->where('state', 'confirm-unsubscribe'));
    expect($subscriber->fresh()->is_active)->toBeTrue()
        ->and($subscriber->fresh()->unsubscribed_at)->toBeNull();

    $this->post(route('public.newsletter.unsubscribe', ['token' => $unsubscribeToken]))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('public/newsletter-status')
            ->where('state', 'unsubscribed'));
    expect($subscriber->fresh()->is_active)->toBeFalse()
        ->and($subscriber->fresh()->unsubscribed_at)->not->toBeNull();

    $this->post(route('public.newsletter.subscribe'), [
        'email' => 'reader@example.test',
        'consent' => '1',
    ])->assertRedirect();
    expect(NewsletterSubscriber::query()->count())->toBe(1)
        ->and($subscriber->fresh()->is_active)->toBeFalse()
        ->and($subscriber->fresh()->unsubscribed_at)->toBeNull()
        ->and($subscriber->fresh()->confirmation_token)->not->toBeNull()
        ->and($subscriber->fresh()->unsubscribe_token)->not->toBe($unsubscribeToken);

    $this->get(route('public.newsletter.unsubscribe', ['token' => $unsubscribeToken]))
        ->assertNotFound();
});

it('allows every active staff member to view and export subscriber data', function (): void {
    $confirmationToken = Str::random(64);
    $unsubscribeToken = Str::random(64);
    $subscriber = NewsletterSubscriber::query()->create([
        'email' => 'active@example.test',
        'name' => 'Active reader',
        'is_active' => true,
        'confirmation_token' => $confirmationToken,
        'unsubscribe_token' => $unsubscribeToken,
        'confirmed_at' => now(),
        'consented_at' => now(),
    ]);
    NewsletterSubscriber::query()->create([
        'email' => 'pending@example.test',
        'is_active' => false,
        'unsubscribe_token' => Str::random(64),
        'consented_at' => now(),
    ]);
    NewsletterSubscriber::query()->create([
        'email' => 'unsafe@example.test',
        'name' => '=HYPERLINK("https://example.test")',
        'is_active' => true,
        'unsubscribe_token' => Str::random(64),
        'confirmed_at' => now(),
        'consented_at' => now(),
    ]);

    $unauthorized = User::factory()->create();
    $this->actingAs($unauthorized)
        ->get(route('admin.newsletter.index'))
        ->assertForbidden();
    $this->get(route('admin.newsletter.export'))
        ->assertForbidden();

    $manager = grantAdminPermissions(
        User::factory()->create(),
        AdminPermission::NewsletterView,
        AdminPermission::NewsletterExport,
    );

    $this->actingAs($manager)
        ->get(route('admin.newsletter.index', ['status' => 'active']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/newsletter/index')
            ->where('filters.status', 'active')
            ->where('subscribers.total', 2)
            ->where('subscribers.data.0.email', 'unsafe@example.test')
            ->where('subscribers.data.1.email', $subscriber->email)
            ->missing('subscribers.data.0.confirmation_token')
            ->missing('subscribers.data.0.unsubscribe_token')
            ->missing('subscribers.data.1.confirmation_token')
            ->missing('subscribers.data.1.unsubscribe_token'));

    $csv = $this->get(route('admin.newsletter.export', [
        'status' => 'active',
    ]))->assertOk()->assertDownload('newsletter-subscribers.csv')->streamedContent();

    expect($csv)->toContain('active@example.test')
        ->toContain("'=HYPERLINK")
        ->not->toContain($confirmationToken)
        ->not->toContain($unsubscribeToken)
        ->not->toContain($subscriber->unsubscribe_token)
        ->not->toContain('pending@example.test');

});
