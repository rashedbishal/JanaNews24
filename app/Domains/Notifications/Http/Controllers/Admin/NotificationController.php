<?php

namespace App\Domains\Notifications\Http\Controllers\Admin;

use App\Domains\Identity\Models\User;
use App\Domains\Notifications\Services\NotificationBellSummary;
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
        $translations = $notification->data['translations'] ?? null;
        $params = $notification->data['translation_params'] ?? [];
        $action = $notification->data['action'] ?? null;
        $title = $notification->data['title'] ?? null;
        $message = $notification->data['message'] ?? null;
        $url = $notification->data['url'] ?? null;

        $supportedActions = [
            'article_approved',
            'article_claimed',
            'article_published',
            'article_rejected',
            'article_submitted',
            'comments_awaiting_moderation',
            'review_overdue',
            'scheduled_publish_failed',
            'revision_requested',
        ];

        if (
            ! is_array($translations)
            && is_string($action)
            && in_array($action, $supportedActions, true)
        ) {
            $translations = [
                'title' => "admin.notifications.{$action}.title",
                'message' => "admin.notifications.{$action}.message",
            ];
        }

        if (is_array($translations) && is_array($params)) {
            $params += array_filter([
                'article' => $notification->data['article_title'] ?? null,
                'remarks' => $notification->data['remarks'] ?? null,
                'count' => $notification->data['comment_count'] ?? null,
            ], static fn (mixed $value): bool => is_string($value) || is_int($value));
            $titleKey = $translations['title'] ?? null;
            $messageKey = $translations['message'] ?? null;
            $articleTitle = $params['article'] ?? null;

            if (! is_string($articleTitle) || $articleTitle === '') {
                $params['article'] = __('admin.notifications.common.article');
            }

            if (
                is_string($messageKey)
                && in_array($action, ['article_rejected', 'revision_requested'], true)
            ) {
                $messageKey .= is_string($params['remarks'] ?? null) && $params['remarks'] !== ''
                    ? '_with_remarks'
                    : '_without_remarks';
            }

            if (is_string($titleKey) && is_string($messageKey)) {
                $title = __($titleKey);
                $message = __($messageKey, $params);
            }
        }

        return [
            'id' => (string) $notification->getKey(),
            'title' => is_string($title) ? $title : __('admin.notifications.common.title'),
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
