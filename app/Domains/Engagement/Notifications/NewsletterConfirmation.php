<?php

namespace App\Domains\Engagement\Notifications;

use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class NewsletterConfirmation extends Notification
{
    public function __construct(
        private readonly string $confirmationToken,
        private readonly string $unsubscribeToken,
    ) {}

    /**
     * @return list<string>
     */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        return (new MailMessage)
            ->subject('JanaNews24 নিউজলেটার সাবস্ক্রিপশন নিশ্চিত করুন')
            ->greeting('প্রিয় পাঠক,')
            ->line('JanaNews24-এর নিউজলেটার পেতে আপনার ইমেইল ঠিকানাটি নিশ্চিত করুন।')
            ->action('সাবস্ক্রিপশন নিশ্চিত করুন', route('public.newsletter.confirm', [
                'token' => $this->confirmationToken,
            ]))
            ->line('আপনি সাবস্ক্রিপশন না করে থাকলে এই ইমেইলটি উপেক্ষা করুন অথবা নিচের লিংকে ক্লিক করে সাবস্ক্রিপশন বাতিল করুন।')
            ->line(route('public.newsletter.unsubscribe', ['token' => $this->unsubscribeToken]))
            ->salutation('ধন্যবাদ, JanaNews24');
    }
}
