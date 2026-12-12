<?php

namespace App\Domains\Editorial\Http\Controllers\Admin;

use App\Domains\Analytics\Services\AnalyticsReport;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Enums\RevisionStatus;
use App\Domains\Editorial\Models\Article;
use App\Domains\Engagement\Enums\CommentStatus;
use App\Domains\Engagement\Models\Comment;
use App\Domains\Identity\Models\User;
use Carbon\CarbonImmutable;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController
{
    public function __invoke(Request $request, AnalyticsReport $analyticsReport): Response
    {
        $user = $request->user('web');
        abort_unless($user instanceof User, 403);

        $widgets = [];

        if ($user->hasAnyPermission(['articles.create', 'articles.edit_own'])) {
            $ownedArticles = Article::query()->where('author_id', $user->getKey());
            $widgets['my_articles'] = [
                'drafts' => (clone $ownedArticles)->where('status', ArticleStatus::Draft->value)->count(),
                'returned' => (clone $ownedArticles)->where('status', ArticleStatus::RevisionRequested->value)->count(),
            ];
        }

        if ($user->hasAnyPermission(['articles.claim', 'articles.reassign'])) {
            $widgets['review'] = [
                'waiting' => Article::query()
                    ->whereNotNull('pending_revision_id')
                    ->whereNull('assigned_editor_id')
                    ->whereHas('pendingRevision', static fn ($query) => $query
                        ->where('status', RevisionStatus::PendingReview->value))
                    ->count(),
                'claimed_by_me' => Article::query()->where('assigned_editor_id', $user->getKey())->count(),
                'overdue' => Article::query()
                    ->whereNotNull('assigned_editor_id')
                    ->where('review_deadline_at', '<', now())
                    ->whereNotNull('pending_revision_id')
                    ->count(),
            ];
        }

        if ($user->hasPermission('articles.publish')) {
            $widgets['publishing'] = [
                'approved' => Article::query()
                    ->whereIn('status', [ArticleStatus::Approved->value, ArticleStatus::Published->value])
                    ->whereHas('pendingRevision', static fn ($query) => $query
                        ->where('status', RevisionStatus::Approved->value)
                        ->whereNull('scheduled_at'))
                    ->count(),
                'scheduled' => Article::query()
                    ->whereIn('status', [ArticleStatus::Scheduled->value, ArticleStatus::Published->value])
                    ->whereHas('pendingRevision', static fn ($query) => $query
                        ->where('status', RevisionStatus::Approved->value)
                        ->whereNotNull('scheduled_at'))
                    ->with('pendingRevision:id,title,scheduled_at')
                    ->orderBy('scheduled_at')
                    ->limit(5)
                    ->get(['id', 'pending_revision_id', 'scheduled_at'])
                    ->map(static fn (Article $article): array => [
                        'id' => (int) $article->getKey(),
                        'title' => $article->pendingRevision->title,
                        'scheduled_at' => $article->pendingRevision->scheduled_at?->toIso8601String(),
                    ])
                    ->all(),
            ];

            $dhakaToday = CarbonImmutable::now('Asia/Dhaka');
            $widgets['published_today'] = Article::query()
                ->where('status', ArticleStatus::Published->value)
                ->where('published_at', '>=', $dhakaToday->startOfDay()->utc())
                ->where('published_at', '<', $dhakaToday->addDay()->startOfDay()->utc())
                ->count();
        }

        if ($user->hasPermission('comments.moderate')) {
            $widgets['comments_pending'] = Comment::query()
                ->where('status', CommentStatus::Pending->value)
                ->count();
        }

        if ($user->hasPermission('analytics.view')) {
            $widgets['top_articles'] = [
                'articles' => $analyticsReport->topArticles(now('UTC')->subHours(24), 5),
            ];
        }

        return Inertia::render('admin/dashboard', ['widgets' => $widgets]);
    }
}
