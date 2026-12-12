<?php

use App\Domains\Engagement\Models\NewsletterSubscriber;
use App\Domains\Engagement\Notifications\NewsletterConfirmation;
use App\Domains\Identity\Models\Permission;
use App\Domains\Identity\Models\Role;
use App\Domains\Identity\Models\User;
use App\Domains\Identity\Services\PermissionResolver;
use Database\Seeders\PermissionSeeder;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(function (): void {
    $this->seed(PermissionSeeder::class);
});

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
        ->and($subscriber->confirmation_token)->not->toBeNull();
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

    $this->post(route('public.newsletter.subscribe'), [
        'email' => 'reader@example.test',
        'name' => 'পাঠক',
        'consent' => '1',
    ])->assertRedirect();

    expect(NewsletterSubscriber::query()->count())->toBe(1);
    Notification::assertSentOnDemandTimes(NewsletterConfirmation::class, 2);
});

it('confirms subscribers and supports one-click unsubscribe and a fresh resubscription', function (): void {
    Notification::fake();

    $this->post(route('public.newsletter.subscribe'), [
        'email' => 'reader@example.test',
        'consent' => '1',
    ])->assertRedirect();
    $subscriber = NewsletterSubscriber::query()->sole();
    $confirmationToken = (string) $subscriber->confirmation_token;
    $unsubscribeToken = (string) $subscriber->unsubscribe_token;

    $this->get(route('public.newsletter.confirm', ['token' => $confirmationToken]))
        ->assertRedirect(route('public.home'));
    expect($subscriber->fresh()->is_active)->toBeTrue()
        ->and($subscriber->fresh()->confirmed_at)->not->toBeNull()
        ->and($subscriber->fresh()->confirmation_token)->toBeNull();

    $this->get(route('public.newsletter.unsubscribe', ['token' => $unsubscribeToken]))
        ->assertRedirect(route('public.home'));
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

it('requires the settings permission to view and export subscriber data', function (): void {
    $subscriber = NewsletterSubscriber::query()->create([
        'email' => 'active@example.test',
        'name' => 'Active reader',
        'is_active' => true,
        'unsubscribe_token' => Str::random(64),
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
    app(PermissionResolver::class)->forgetForUser($unauthorized);
    $this->actingAs($unauthorized)
        ->get(route('admin.newsletter.index'))
        ->assertForbidden();
    $this->get(route('admin.newsletter.export'))
        ->assertForbidden();

    $role = Role::query()->create([
        'name' => 'newsletter-manager-'.Str::lower(Str::random(8)),
        'display_name' => 'Newsletter manager',
        'is_system' => false,
    ]);
    $role->permissions()->attach(Permission::query()->where('name', 'settings.manage')->firstOrFail());
    $manager = User::factory()->create();
    $manager->roles()->attach($role, ['assigned_at' => now()]);
    app(PermissionResolver::class)->forgetForUser($manager);

    $this->actingAs($manager)
        ->get(route('admin.newsletter.index', ['status' => 'active']))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('admin/newsletter/index')
            ->where('filters.status', 'active')
            ->where('subscribers.total', 2)
            ->where('subscribers.data.0.email', 'unsafe@example.test')
            ->where('subscribers.data.1.email', $subscriber->email));

    $csv = $this->get(route('admin.newsletter.export', [
        'status' => 'active',
    ]))->assertOk()->assertDownload('newsletter-subscribers.csv')->streamedContent();

    expect($csv)->toContain('active@example.test')
        ->toContain("'=HYPERLINK")
        ->not->toContain('pending@example.test');

    app(PermissionResolver::class)->forgetForUser($unauthorized);
    app(PermissionResolver::class)->forgetForUser($manager);
});
