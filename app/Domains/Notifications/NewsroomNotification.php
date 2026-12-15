<?php

namespace App\Domains\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;

abstract class NewsroomNotification extends Notification
{
    use Queueable;

    /**
     * @param  array<string, mixed>  $data
     */
    public function __construct(protected readonly array $data) {}

    /**
     * @return list<string>
     */
    public function via(object $notifiable): array
    {
        return ['database'];
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        $action = $this->action();

        return [
            ...$this->data,
            'action' => $action,
            'translations' => [
                'title' => "admin.notifications.{$action}.title",
                'message' => "admin.notifications.{$action}.message",
            ],
            'translation_params' => array_filter([
                'article' => $this->data['article_title'] ?? null,
                'remarks' => $this->data['remarks'] ?? null,
                'count' => $this->data['comment_count'] ?? null,
            ], static fn (mixed $value): bool => is_string($value) || is_int($value)),
            'url' => $this->url(),
        ];
    }

    abstract protected function action(): string;

    protected function url(): ?string
    {
        $articleId = $this->data['article_id'] ?? null;

        if (! is_int($articleId) && ! (is_string($articleId) && ctype_digit($articleId))) {
            return null;
        }

        return route('admin.articles.show', ['article' => $articleId], absolute: false);
    }
}
