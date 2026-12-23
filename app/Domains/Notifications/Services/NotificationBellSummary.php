<?php

namespace App\Domains\Notifications\Services;

use App\Domains\Identity\Models\User;
use Illuminate\Notifications\DatabaseNotification;

class NotificationBellSummary
{
    public function __construct(private readonly NotificationPresenter $presenter) {}

    /**
     * @return array{
     *     unread_count: int,
     *     latest: list<array{id: string, title: string, message: string, url: string|null, type: string, created_at: string}>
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
                    ->map(function (DatabaseNotification $notification): array {
                        $item = $this->presenter->present($notification);

                        return [
                            'id' => $item['id'],
                            'title' => $item['title'],
                            'message' => $item['message'],
                            'url' => $item['url'],
                            'type' => $item['type'],
                            'created_at' => $item['created_at'],
                        ];
                    })
                    ->all(),
            ),
        ];
    }
}
