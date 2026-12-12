<?php

namespace App\Domains\Readers\Notifications;

use App\Domains\Readers\Models\Reader;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class ReaderPasswordReset extends Notification
{
    public function __construct(private readonly string $token) {}

    /**
     * @return list<string>
     */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(Reader $reader): MailMessage
    {
        $resetUrl = route('reader.password.reset', [
            'token' => $this->token,
            'email' => $reader->email,
        ]);

        return (new MailMessage)
            ->subject('পাসওয়ার্ড পরিবর্তনের অনুরোধ')
            ->greeting('প্রিয় '.$reader->name.',')
            ->line('আপনার JanaNews24 পাঠক অ্যাকাউন্টের পাসওয়ার্ড পরিবর্তনের অনুরোধ করা হয়েছে।')
            ->action('নতুন পাসওয়ার্ড দিন', $resetUrl)
            ->line('আপনি এই অনুরোধ না করলে ইমেইলটি উপেক্ষা করুন।')
            ->salutation('ধন্যবাদ, JanaNews24');
    }
}
