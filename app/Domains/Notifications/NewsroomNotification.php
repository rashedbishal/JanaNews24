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
        return [
            ...$this->data,
            'action' => $this->action(),
            'title' => $this->title(),
            'message' => $this->message(),
            'url' => $this->url(),
        ];
    }

    abstract protected function action(): string;

    abstract protected function title(): string;

    abstract protected function message(): string;

    protected function url(): ?string
    {
        $articleId = $this->data['article_id'] ?? null;

        if (! is_int($articleId) && ! (is_string($articleId) && ctype_digit($articleId))) {
            return null;
        }

        return route('admin.articles.show', ['article' => $articleId]);
    }

    protected function articleTitle(): string
    {
        $title = $this->data['article_title'] ?? null;

        return is_string($title) && $title !== '' ? $title : 'একটি সংবাদ';
    }
}
