<?php

namespace App\Domains\Editorial\Http\Requests\Admin;

use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use LogicException;

abstract class ArticleWorkflowRequest extends FormRequest
{
    abstract protected function ability(): string;

    public function authorize(): bool
    {
        $user = $this->user();
        $article = $this->route('article');

        return $user instanceof User
            && $article instanceof Article
            && match ($this->ability()) {
                'submit', 'withdraw' => $user->hasPermission('articles.submit'),
                'claim' => $user->hasPermission('articles.claim'),
                'release' => $user->hasAnyPermission(['articles.claim', 'articles.reassign']),
                'reassign' => $user->hasPermission('articles.reassign'),
                'requestRevision' => $user->hasPermission('articles.review'),
                'approve', 'reject' => $user->hasPermission('articles.approve'),
                'reopen' => $user->hasPermission('articles.edit_any'),
                default => throw new LogicException('Unknown article workflow ability.'),
            };
    }
}
