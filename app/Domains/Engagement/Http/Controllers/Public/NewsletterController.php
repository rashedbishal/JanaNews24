<?php

namespace App\Domains\Engagement\Http\Controllers\Public;

use App\Domains\Engagement\Actions\SubscribeToNewsletter;
use App\Domains\Engagement\Http\Requests\Public\SubscribeToNewsletterRequest;
use App\Domains\Engagement\Models\NewsletterSubscriber;
use Illuminate\Http\RedirectResponse;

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
            $confirmationSent
                ? 'সাবস্ক্রিপশন নিশ্চিত করতে আপনার ইমেইলে পাঠানো লিংকে ক্লিক করুন।'
                : 'এই ইমেইল ঠিকানাটি ইতোমধ্যে নিউজলেটারে যুক্ত আছে।',
        );
    }

    public function confirm(string $token): RedirectResponse
    {
        $subscriber = NewsletterSubscriber::query()
            ->where('confirmation_token', $token)
            ->firstOrFail();

        $subscriber->forceFill([
            'is_active' => true,
            'confirmation_token' => null,
            'confirmed_at' => now(),
            'unsubscribed_at' => null,
        ])->save();

        return to_route('public.home')
            ->with('success', 'আপনার নিউজলেটার সাবস্ক্রিপশন নিশ্চিত হয়েছে।');
    }

    public function unsubscribe(string $token): RedirectResponse
    {
        $subscriber = NewsletterSubscriber::query()
            ->where('unsubscribe_token', $token)
            ->firstOrFail();

        $subscriber->forceFill([
            'is_active' => false,
            'confirmation_token' => null,
            'unsubscribed_at' => now(),
        ])->save();

        return to_route('public.home')
            ->with('success', 'আপনার নিউজলেটার সাবস্ক্রিপশন বাতিল হয়েছে।');
    }
}
