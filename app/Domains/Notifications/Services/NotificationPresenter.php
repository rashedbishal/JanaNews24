<?php

namespace App\Domains\Notifications\Services;

use Illuminate\Notifications\DatabaseNotification;

/**
 * Turns a stored database notification into what the CMS shows: translated
 * title and message, and the staff page it leads to.
 */
class NotificationPresenter
{
    /**
     * @return array{id: string, title: string, message: string, url: string|null, type: string, created_at: string, read: bool}
     */
    public function present(DatabaseNotification $notification): array
    {
        $translations = $notification->data['translations'] ?? null;
        $params = $notification->data['translation_params'] ?? [];
        $action = $notification->data['action'] ?? null;
        $title = $notification->data['title'] ?? null;
        $message = $notification->data['message'] ?? null;
        $url = $this->adminPath($notification->data['url'] ?? null);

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
            'url' => $url,
            'type' => is_string($action) ? $action : '',
            'created_at' => $notification->created_at?->toIso8601String() ?? '',
            'read' => $notification->read_at !== null,
        ];
    }

    /**
     * Only the path of a staff page is ever returned. Notifications saved
     * before this check hold a full address, so the host is dropped rather
     * than trusted, and anything outside /admin/ is refused.
     */
    public function adminPath(mixed $url): ?string
    {
        if (! is_string($url)) {
            return null;
        }

        $path = parse_url($url, PHP_URL_PATH);

        return is_string($path) && str_starts_with($path, '/admin/') ? $path : null;
    }
}
