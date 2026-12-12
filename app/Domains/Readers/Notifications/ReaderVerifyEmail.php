<?php

namespace App\Domains\Readers\Notifications;

use App\Domains\Readers\Models\Reader;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Facades\URL;

class ReaderVerifyEmail extends Notification
{
    /**
     * @return list<string>
     */
    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(Reader $reader): MailMessage
    {
        $verificationUrl = URL::temporarySignedRoute(
            'reader.verification.verify',
            now()->addMinutes((int) config('auth.verification.expire', 60)),
            [
                'id' => $reader->getKey(),
                'hash' => sha1($reader->getEmailForVerification()),
            ],
        );

        return (new MailMessage)
            ->subject('ইমেইল ঠিকানা যাচাই করুন')
            ->greeting('প্রিয় '.$reader->name.',')
            ->line('আপনার JanaNews24 পাঠক অ্যাকাউন্ট চালু করতে ইমেইল ঠিকানাটি যাচাই করুন।')
            ->action('ইমেইল যাচাই করুন', $verificationUrl)
            ->line('এই লিংকটি '.(int) config('auth.verification.expire', 60).' মিনিটের জন্য কার্যকর।')
            ->salutation('ধন্যবাদ, JanaNews24');
    }
}
