<?php

namespace App\Domains\Engagement\Actions;

use App\Domains\Engagement\Models\NewsletterSubscriber;
use App\Domains\Engagement\Notifications\NewsletterConfirmation;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Str;

class SubscribeToNewsletter
{
    public function handle(string $email, ?string $name): bool
    {
        $confirmationToken = Str::random(64);
        $subscriber = DB::transaction(function () use ($email, $name, $confirmationToken): ?NewsletterSubscriber {
            $subscriber = NewsletterSubscriber::query()
                ->where('email', $email)
                ->lockForUpdate()
                ->first();

            if ($subscriber?->is_active && $subscriber->unsubscribed_at === null) {
                return null;
            }

            if ($subscriber === null) {
                $subscriber = new NewsletterSubscriber([
                    'email' => $email,
                    'name' => $name,
                    'unsubscribe_token' => Str::random(64),
                ]);
            } elseif ($subscriber->unsubscribed_at !== null) {
                $subscriber->unsubscribe_token = Str::random(64);
            }

            $subscriber->fill([
                'name' => $name,
                'is_active' => false,
                'confirmation_token' => $confirmationToken,
                'confirmation_expires_at' => now()->addDays(
                    (int) config('newsletter.confirmation_ttl_days', 7),
                ),
                'confirmed_at' => null,
                'consented_at' => now(),
                'unsubscribed_at' => null,
            ]);
            $subscriber->save();

            return $subscriber;
        });

        if ($subscriber === null) {
            return false;
        }

        Notification::route('mail', $subscriber->email)->notify(
            new NewsletterConfirmation(
                $confirmationToken,
                $subscriber->unsubscribe_token,
            ),
        );

        return true;
    }
}
