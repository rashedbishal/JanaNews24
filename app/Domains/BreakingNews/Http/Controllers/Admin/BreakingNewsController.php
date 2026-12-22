<?php

namespace App\Domains\BreakingNews\Http\Controllers\Admin;

use App\Domains\BreakingNews\Actions\ManageBreakingNews;
use App\Domains\BreakingNews\Http\Requests\Admin\ReorderBreakingNewsRequest;
use App\Domains\BreakingNews\Http\Requests\Admin\SaveBreakingNewsRequest;
use App\Domains\BreakingNews\Models\BreakingNews;
use App\Domains\Identity\Models\User;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class BreakingNewsController
{
    public function index(): Response
    {
        $items = BreakingNews::query()
            ->with('article:id,title,slug,status')
            ->orderBy('display_order')
            ->orderBy('id')
            ->get()
            ->map(static fn (BreakingNews $item): array => [
                'id' => (int) $item->getKey(),
                'article_id' => (int) $item->article_id,
                'article_title' => $item->article->title ?? __('admin.labels.article_unavailable'),
                'article_slug' => $item->article?->slug,
                'article_status' => $item->article?->status?->value,
                'headline_override' => $item->headline_override,
                'display_order' => $item->display_order,
                'starts_at' => $item->starts_at?->toIso8601String(),
                'ends_at' => $item->ends_at?->toIso8601String(),
                'is_active' => $item->is_active,
            ])
            ->values()
            ->all();

        return Inertia::render('admin/breaking-news/index', ['items' => $items]);
    }

    public function store(
        SaveBreakingNewsRequest $request,
        ManageBreakingNews $manager,
    ): RedirectResponse {
        $actor = $request->user();
        abort_unless($actor instanceof User, 401);
        $manager->save(null, $request->validated(), $actor);

        return to_route('admin.breaking-news.index')->with('success', __('admin.flash.breaking_news_added'));
    }

    public function update(
        SaveBreakingNewsRequest $request,
        BreakingNews $breakingNews,
        ManageBreakingNews $manager,
    ): RedirectResponse {
        $actor = $request->user();
        abort_unless($actor instanceof User, 401);
        $manager->save($breakingNews, $request->validated(), $actor);

        return to_route('admin.breaking-news.index')->with('success', __('admin.flash.updated', [
            'entity' => __('admin.entities.breaking_news'),
        ]));
    }

    public function destroy(BreakingNews $breakingNews, ManageBreakingNews $manager): RedirectResponse
    {
        $manager->delete($breakingNews);

        return to_route('admin.breaking-news.index')->with('success', __('admin.flash.deleted', [
            'entity' => __('admin.entities.breaking_news'),
        ]));
    }

    public function reorder(
        ReorderBreakingNewsRequest $request,
        ManageBreakingNews $manager,
    ): RedirectResponse {
        $manager->reorder($request->validated('order'));

        return to_route('admin.breaking-news.index')->with('success', __('admin.flash.breaking_news_reordered'));
    }
}
