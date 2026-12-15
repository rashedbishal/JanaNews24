<?php

namespace App\Domains\Readers\Notifications;

use App\Domains\Readers\Models\Reader;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class ReaderRegistrationCode extends Notification
{
    public function __construct(private readonly string $code) {}

    /**
     * @return list<string>
     */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(Reader $reader): MailMessage
    {
        return (new MailMessage)
            ->subject('JanaNews24 অ্যাকাউন্ট যাচাই কোড')
            ->greeting('প্রিয় '.$reader->name.',')
            ->line('আপনার JanaNews24 অ্যাকাউন্ট যাচাই কোড:')
            ->line('**'.$this->code.'**')
            ->line('এই কোডটি ১০ মিনিটের জন্য কার্যকর হতে পারে।');
    }
}
