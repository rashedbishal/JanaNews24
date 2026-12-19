<?php

namespace App\Domains\Editorial\Http\Controllers\Admin;

use App\Domains\Analytics\Services\AnalyticsReport;
use App\Domains\Editorial\Enums\ArticleStatus;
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

        if ($user->hasPermission('articles.view')) {
            $dhakaToday = CarbonImmutable::now('Asia/Dhaka');
            $publishedToday = Article::query()
                ->where('status', ArticleStatus::Published->value)
                ->where('published_at', '>=', $dhakaToday->startOfDay()->utc())
                ->where('published_at', '<', $dhakaToday->addDay()->startOfDay()->utc())
                ->count();

            $directStatuses = [
                ArticleStatus::Scheduled->value,
                ArticleStatus::Published->value,
                ArticleStatus::Archived->value,
            ];
            $directArticles = Article::query()
                ->whereIn('status', $directStatuses)
                ->with(['author:id,name', 'category:id,name'])
                ->orderByDesc('published_at')
                ->orderByDesc('id');

            $widgets['direct_posting'] = [
                'counts' => [
                    'scheduled' => Article::query()->where('status', ArticleStatus::Scheduled->value)->count(),
                    'published' => Article::query()->where('status', ArticleStatus::Published->value)->count(),
                    'archived' => Article::query()->where('status', ArticleStatus::Archived->value)->count(),
                    'posted_today' => $publishedToday,
                ],
                'recent_articles' => (clone $directArticles)
                    ->limit(5)
                    ->get()
                    ->map(static fn (Article $article): array => [
                        'id' => (int) $article->getKey(),
                        'title' => $article->title,
                        'status' => $article->status->value,
                        'author_name' => $article->author?->name,
                        'category_name' => $article->category?->name,
                        'published_at' => $article->published_at?->toIso8601String(),
                        'go_live_at' => $article->go_live_at?->toIso8601String(),
                    ])
                    ->all(),
                'scheduled_articles' => Article::query()
                    ->where('status', ArticleStatus::Scheduled->value)
                    ->whereNotNull('go_live_at')
                    ->with('author:id,name')
                    ->orderBy('go_live_at')
                    ->orderBy('id')
                    ->limit(5)
                    ->get(['id', 'author_id', 'title', 'go_live_at'])
                    ->map(static fn (Article $article): array => [
                        'id' => (int) $article->getKey(),
                        'title' => $article->title,
                        'status' => ArticleStatus::Scheduled->value,
                        'author_name' => $article->author?->name,
                        'go_live_at' => $article->go_live_at?->toIso8601String(),
                    ])
                    ->all(),
                'latest_live' => Article::query()
                    ->publicVisible()
                    ->with(['author:id,name', 'category:id,name'])
                    ->orderByDesc('published_at')
                    ->orderByDesc('id')
                    ->limit(5)
                    ->get(['id', 'author_id', 'category_id', 'title', 'published_at'])
                    ->map(static fn (Article $article): array => [
                        'id' => (int) $article->getKey(),
                        'title' => $article->title,
                        'status' => ArticleStatus::Published->value,
                        'author_name' => $article->author?->name,
                        'category_name' => $article->category?->name,
                        'published_at' => $article->published_at?->toIso8601String(),
                    ])
                    ->all(),
            ];
        }

        if ($user->hasPermission('comments.view')) {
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
