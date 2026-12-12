<?php

namespace App\Domains\Editorial\Http\Controllers\Admin;

use App\Domains\Editorial\Models\Article;
use App\Domains\Identity\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ReviewQueueController
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        abort_unless(
            $user instanceof User && $user->hasAnyPermission(['articles.claim', 'articles.reassign']),
            403,
        );

        $defaultTab = $user->hasPermission('articles.claim') ? 'waiting' : 'all';
        $filters = $request->validate([
            'tab' => ['nullable', Rule::in(['waiting', 'mine', 'all', 'overdue'])],
        ]);
        $tab = $filters['tab'] ?? $defaultTab;

        abort_if(
            in_array($tab, ['waiting', 'mine'], true) && ! $user->hasPermission('articles.claim'),
            403,
        );
        abort_if(
            in_array($tab, ['all', 'overdue'], true) && ! $user->hasPermission('articles.reassign'),
            403,
        );

        $query = Article::query()
            ->with([
                'author:id,name',
                'assignedEditor:id,name',
                'pendingRevision:id,article_id,version_number,title,status,submitted_at',
            ])
            ->whereNotNull('pending_revision_id')
            ->whereHas(
                'pendingRevision',
                static fn (Builder $builder): Builder => $builder->where('status', 'pending_review'),
            );

        if ($tab === 'waiting') {
            $query->whereNull('assigned_editor_id');
        } elseif ($tab === 'mine') {
            $query->where('assigned_editor_id', $user->getKey());
        } elseif ($tab === 'all') {
            $query->whereNotNull('assigned_editor_id');
        } else {
            $query
                ->whereNotNull('assigned_editor_id')
                ->whereNotNull('review_deadline_at')
                ->where('review_deadline_at', '<', now());
        }

        $articles = $query->latest('updated_at')->paginate(20)->withQueryString();
        $articles->through(static fn (Article $article): array => [
            'id' => (int) $article->getKey(),
            'title' => $article->pendingRevision->title,
            'status' => $article->status->value,
            'author_name' => $article->author?->name,
            'assigned_editor_name' => $article->assignedEditor?->name,
            'review_deadline_at' => $article->review_deadline_at?->toIso8601String(),
            'submitted_at' => $article->pendingRevision?->submitted_at?->toIso8601String(),
            'show_url' => route('admin.articles.show', $article),
        ]);

        $tabs = [
            ['value' => 'waiting', 'label' => 'অপেক্ষমাণ'],
            ['value' => 'mine', 'label' => 'আমার দাবি'],
        ];

        if ($user->hasPermission('articles.reassign')) {
            $tabs[] = ['value' => 'all', 'label' => 'সব দাবি'];
            $tabs[] = ['value' => 'overdue', 'label' => 'মেয়াদোত্তীর্ণ'];
        }

        return Inertia::render('admin/review/index', [
            'articles' => $articles,
            'tab' => $tab,
            'tabs' => array_values(array_filter(
                $tabs,
                fn (array $candidate): bool => in_array($candidate['value'], ['all', 'overdue'], true)
                    ? $user->hasPermission('articles.reassign')
                    : $user->hasPermission('articles.claim'),
            )),
            'canReassign' => $user->hasPermission('articles.reassign'),
        ]);
    }
}
