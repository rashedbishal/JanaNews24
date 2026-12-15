<?php

namespace App\Domains\Notifications\Http\Controllers\Admin;

use App\Domains\Identity\Models\User;
use App\Domains\Notifications\Services\NotificationBellSummary;
use App\Domains\Notifications\Services\NotificationPresenter;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Notifications\DatabaseNotification;
use Inertia\Inertia;
use Inertia\Response;

class NotificationController
{
    public function summary(
        Request $request,
        NotificationBellSummary $summary,
    ): JsonResponse {
        return response()->json($summary->forUser($this->staffUser($request)));
    }

    public function index(Request $request, NotificationPresenter $presenter): Response
    {
        $user = $this->staffUser($request);

        return Inertia::render('admin/notifications/index', [
            'notifications' => $user->notifications()
                ->latest()
                ->paginate(20)
                ->through(fn (DatabaseNotification $notification): array => $presenter->present($notification)),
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

    private function staffUser(Request $request): User
    {
        $user = $request->user('web');

        abort_unless($user instanceof User, 403);

        return $user;
    }
}
