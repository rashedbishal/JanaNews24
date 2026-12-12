<?php

namespace App\Domains\Editorial\Http\Requests\Admin;

use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use LogicException;

class ArticlePublishRequest extends FormRequest
{
    public function authorize(): bool
    {
        $user = $this->user();
        $article = $this->route('article');

        if (! $user instanceof User || ! $article instanceof Article) {
            return false;
        }

        return match ($this->route()->getName()) {
            'admin.articles.publish', 'admin.articles.schedule', 'admin.articles.unschedule' => $user->hasPermission('articles.publish'),
            'admin.articles.archive' => $user->hasPermission('articles.archive'),
            'admin.articles.restore' => $user->hasPermission('articles.archive')
                && $user->hasPermission('articles.publish'),
            'admin.articles.invalidate-approval' => $user->hasPermission('articles.edit_any'),
            default => throw new LogicException('Unknown article publication route.'),
        };
    }

    /**
     * @return array<string, list<string>>
     */
    public function rules(): array
    {
        return $this->route()->getName() === 'admin.articles.schedule'
            ? ['scheduled_at' => ['required', 'date_format:Y-m-d\TH:i']]
            : [];
    }
}
