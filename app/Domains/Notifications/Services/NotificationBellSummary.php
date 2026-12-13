<?php

namespace App\Domains\Notifications\Services;

use App\Domains\Identity\Models\User;
use Illuminate\Notifications\DatabaseNotification;

class NotificationBellSummary
{
    /**
     * @return array{
     *     unread_count: int,
     *     latest: list<array{id: string, title: string, message: string, url: string|null}>
     * }
     */
    public function forUser(User $user): array
    {
        return [
            'unread_count' => $user->unreadNotifications()->count(),
            'latest' => array_values(
                $user->unreadNotifications()
                    ->latest()
                    ->limit(5)
                    ->get()
                    ->map(static function (DatabaseNotification $notification): array {
                        $title = $notification->data['title'] ?? null;
                        $message = $notification->data['message'] ?? null;
                        $url = $notification->data['url'] ?? null;

                        return [
                            'id' => (string) $notification->getKey(),
                            'title' => is_string($title) ? $title : 'নতুন বিজ্ঞপ্তি',
                            'message' => is_string($message) ? $message : '',
                            'url' => is_string($url) && str_starts_with($url, '/admin/') ? $url : null,
                        ];
                    })
                    ->all(),
            ),
        ];
    }
}
