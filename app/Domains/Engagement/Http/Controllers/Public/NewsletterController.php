<?php

namespace App\Domains\Engagement\Http\Controllers\Public;

use App\Domains\Engagement\Actions\SubscribeToNewsletter;
use App\Domains\Engagement\Http\Requests\Public\SubscribeToNewsletterRequest;
use App\Domains\Engagement\Models\NewsletterSubscriber;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;
use Symfony\Component\HttpFoundation\Response;

class NewsletterController
{
    public function subscribe(
        SubscribeToNewsletterRequest $request,
        SubscribeToNewsletter $subscribeToNewsletter,
    ): RedirectResponse {
        $validated = $request->validated();
        $confirmationSent = $subscribeToNewsletter->handle(
            (string) $validated['email'],
            isset($validated['name']) ? (string) $validated['name'] : null,
        );

        return back()->with(
            'success',
            __($confirmationSent ? 'newsletter.subscribe_sent' : 'newsletter.subscribe_exists'),
        );
    }

    public function confirm(Request $request, string $token): Response
    {
        $state = DB::transaction(function () use ($token): string {
            $subscriber = NewsletterSubscriber::query()
                ->where('confirmation_token', $token)
                ->lockForUpdate()
                ->first();

            if ($subscriber === null || ! self::matchesToken($subscriber->confirmation_token, $token)) {
                return 'invalid';
            }

            if ($subscriber->confirmed_at !== null) {
                return 'already-confirmed';
            }

            if (
                $subscriber->confirmation_expires_at === null
                || ! $subscriber->confirmation_expires_at->isFuture()
            ) {
                return 'invalid';
            }

            $subscriber->forceFill([
                'is_active' => true,
                'confirmation_token' => null,
                'confirmation_expires_at' => null,
                'confirmed_at' => now(),
                'unsubscribed_at' => null,
            ])->save();

            return 'confirmed';
        });

        if ($state === 'invalid') {
            return $this->notFound($request);
        }

        return $this->statusPage(
            $state,
            $state === 'confirmed' ? 'confirmed_title' : 'already_confirmed_title',
            $state === 'confirmed' ? 'confirmed' : 'already_confirmed',
        )->toResponse($request);
    }

    public function unsubscribe(Request $request, string $token): Response
    {
        $subscriber = NewsletterSubscriber::query()
            ->where('unsubscribe_token', $token)
            ->first();

        if ($subscriber === null || ! self::matchesToken($subscriber->unsubscribe_token, $token)) {
            return $this->notFound($request);
        }

        if ($subscriber->unsubscribed_at !== null) {
            return $this->statusPage(
                'already-unsubscribed',
                'already_unsubscribed_title',
                'already_unsubscribed',
            )->toResponse($request);
        }

        return $this->statusPage(
            'confirm-unsubscribe',
            'unsubscribe_title',
            'unsubscribe_prompt',
            $token,
            __('newsletter.unsubscribe_button'),
        )->toResponse($request);
    }

    public function unsubscribeConfirm(Request $request, string $token): Response
    {
        $state = DB::transaction(function () use ($token): string {
            $subscriber = NewsletterSubscriber::query()
                ->where('unsubscribe_token', $token)
                ->lockForUpdate()
                ->first();

            if ($subscriber === null || ! self::matchesToken($subscriber->unsubscribe_token, $token)) {
                return 'invalid';
            }

            if ($subscriber->unsubscribed_at !== null) {
                return 'already-unsubscribed';
            }

            $subscriber->forceFill([
                'is_active' => false,
                'confirmation_token' => null,
                'confirmation_expires_at' => null,
                'unsubscribed_at' => now(),
            ])->save();

            return 'unsubscribed';
        });

        if ($state === 'invalid') {
            return $this->notFound($request);
        }

        return $this->statusPage(
            $state,
            $state === 'unsubscribed' ? 'unsubscribed_title' : 'already_unsubscribed_title',
            $state === 'unsubscribed' ? 'unsubscribed' : 'already_unsubscribed',
        )->toResponse($request);
    }

    private function notFound(Request $request): Response
    {
        return $this->statusPage('invalid', 'invalid_link_title', 'invalid_link')
            ->toResponse($request)
            ->setStatusCode(Response::HTTP_NOT_FOUND);
    }

    private function statusPage(
        string $state,
        string $titleKey,
        string $messageKey,
        ?string $token = null,
        ?string $actionLabel = null,
    ): InertiaResponse {
        return Inertia::render('public/newsletter-status', [
            'state' => $state,
            'title' => __("newsletter.{$titleKey}"),
            'message' => __("newsletter.{$messageKey}"),
            'token' => $token,
            'action_label' => $actionLabel,
        ]);
    }

    private static function matchesToken(?string $stored, string $provided): bool
    {
        return $stored !== null && hash_equals($stored, $provided);
    }
}
