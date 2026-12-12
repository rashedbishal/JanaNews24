<?php

namespace App\Domains\Notifications\Http\Controllers\Admin;

use App\Domains\Identity\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Notifications\DatabaseNotification;
use Inertia\Inertia;
use Inertia\Response;

class NotificationController
{
    public function index(Request $request): Response
    {
        $user = $this->staffUser($request);

        return Inertia::render('admin/notifications/index', [
            'notifications' => $user->notifications()
                ->latest()
                ->paginate(20)
                ->through(fn (DatabaseNotification $notification): array => $this->present($notification)),
            'unreadCount' => $user->unreadNotifications()->count(),
        ]);
    }

    public function read(Request $request, string $notification): RedirectResponse
    {
        $this->staffUser($request)
            ->notifications()
            ->whereKey($notification)
            ->firstOrFail()
            ->markAsRead();

        return back();
    }

    public function readAll(Request $request): RedirectResponse
    {
        $this->staffUser($request)
            ->unreadNotifications()
            ->update(['read_at' => now()]);

        return back();
    }

    /**
     * @return array{id: string, title: string, message: string, url: string|null, created_at: string, read: bool}
     */
    private function present(DatabaseNotification $notification): array
    {
        $title = $notification->data['title'] ?? null;
        $message = $notification->data['message'] ?? null;
        $url = $notification->data['url'] ?? null;

        return [
            'id' => (string) $notification->getKey(),
            'title' => is_string($title) ? $title : 'নতুন বিজ্ঞপ্তি',
            'message' => is_string($message) ? $message : '',
            'url' => is_string($url) && str_starts_with($url, '/admin/') ? $url : null,
            'created_at' => $notification->created_at?->toIso8601String() ?? '',
            'read' => $notification->read_at !== null,
        ];
    }

    private function staffUser(Request $request): User
    {
        $user = $request->user('web');

        abort_unless($user instanceof User, 403);

        return $user;
    }
}
