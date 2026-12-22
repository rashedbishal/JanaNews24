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
            ->subject(__('newsletter.mail.subject'))
            ->greeting(__('newsletter.mail.greeting'))
            ->line(__('newsletter.mail.confirmation_intro'))
            ->action(__('newsletter.mail.confirm_action'), route('public.newsletter.confirm', [
                'token' => $this->confirmationToken,
            ]))
            ->line(__('newsletter.mail.ignore_or_unsubscribe'))
            ->line(route('public.newsletter.unsubscribe', ['token' => $this->unsubscribeToken]))
            ->salutation(__('newsletter.mail.salutation'));
    }
}
