<?php

namespace App\Domains\Editorial\Http\Controllers\Admin;

use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Models\ArticleRevision;
use App\Domains\Editorial\Models\ArticleWorkflow;
use App\Domains\Editorial\Services\ArticleRevisionComparator;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class ArticleRevisionController
{
    public function index(Article $article): Response
    {
        Gate::authorize('view', $article);

        $revisions = $article->revisions()
            ->with(['editor:id,name', 'classifier:id,name'])
            ->orderByDesc('version_number')
            ->paginate(20)
            ->through(static fn (ArticleRevision $revision): array => [
                'id' => (int) $revision->getKey(),
                'version_number' => $revision->version_number,
                'status' => $revision->status->value,
                'change_type' => $revision->change_type->value,
                'title' => $revision->title,
                'editor_name' => $revision->editor?->name,
                'classified_by_name' => $revision->classifier?->name,
                'created_at' => $revision->created_at?->toIso8601String(),
                'submitted_at' => $revision->submitted_at?->toIso8601String(),
                'approved_at' => $revision->approved_at?->toIso8601String(),
                'published_at' => $revision->published_at?->toIso8601String(),
                'url' => route('admin.articles.revisions.show', [$article, $revision]),
            ]);

        $workflows = $article->workflows()
            ->with('actor:id,name')
            ->latest('id')
            ->get()
            ->map(static fn (ArticleWorkflow $workflow): array => [
                'action' => $workflow->action,
                'from_status' => $workflow->from_status,
                'to_status' => $workflow->to_status,
                'remarks' => $workflow->remarks,
                'actor_name' => $workflow->actor?->name,
                'created_at' => $workflow->created_at?->toIso8601String(),
                'revision_id' => $workflow->revision_id === null ? null : (int) $workflow->revision_id,
            ]);

        return Inertia::render('admin/articles/revisions/index', [
            'article' => ['id' => (int) $article->getKey(), 'title' => $article->title],
            'revisions' => $revisions,
            'revisionOptions' => $article->revisions()
                ->orderByDesc('version_number')
                ->get(['id', 'version_number'])
                ->map(static fn (ArticleRevision $revision): array => [
                    'id' => (int) $revision->getKey(),
                    'version_number' => $revision->version_number,
                ]),
            'workflows' => $workflows,
        ]);
    }

    public function show(Article $article, int $revision): Response
    {
        Gate::authorize('view', $article);
        $snapshot = $article->revisions()->with('editor:id,name')->whereKey($revision)->firstOrFail();

        return Inertia::render('admin/articles/revisions/show', [
            'article' => ['id' => (int) $article->getKey(), 'title' => $article->title],
            'revision' => [
                'id' => (int) $snapshot->getKey(),
                'version_number' => $snapshot->version_number,
                'status' => $snapshot->status->value,
                'change_type' => $snapshot->change_type->value,
                'title' => $snapshot->title,
                'slug' => $snapshot->slug,
                'subtitle' => $snapshot->subtitle,
                'summary' => $snapshot->summary,
                'body' => $snapshot->body,
                'body_plain_text' => $snapshot->body_plain_text,
                'categories_snapshot' => $snapshot->categories_snapshot ?? [],
                'tags_snapshot' => $snapshot->tags_snapshot ?? [],
                'authors_snapshot' => $snapshot->authors_snapshot ?? [],
                'edited_by' => $snapshot->editor?->name,
                'created_at' => $snapshot->created_at?->toIso8601String(),
                'classification_remarks' => $snapshot->classification_remarks,
            ],
        ]);
    }

    public function compare(
        Request $request,
        Article $article,
        ArticleRevisionComparator $comparator,
    ): Response {
        Gate::authorize('view', $article);
        $validated = $request->validate([
            'from' => ['required', 'integer'],
            'to' => ['required', 'integer', 'different:from'],
        ]);
        $from = $article->revisions()->find((int) $validated['from']);
        $to = $article->revisions()->find((int) $validated['to']);

        if (! $from instanceof ArticleRevision || ! $to instanceof ArticleRevision) {
            throw ValidationException::withMessages([
                'revisions' => 'তুলনার জন্য নির্বাচিত সংস্করণ দুটি এই সংবাদের হতে হবে।',
            ]);
        }

        return Inertia::render('admin/articles/revisions/compare', [
            'article' => ['id' => (int) $article->getKey(), 'title' => $article->title],
            'from' => ['id' => (int) $from->getKey(), 'version_number' => $from->version_number],
            'to' => ['id' => (int) $to->getKey(), 'version_number' => $to->version_number],
            'revisionOptions' => $article->revisions()
                ->orderByDesc('version_number')
                ->get(['id', 'version_number'])
                ->map(static fn (ArticleRevision $revision): array => [
                    'id' => (int) $revision->getKey(),
                    'version_number' => $revision->version_number,
                ]),
            'comparison' => $comparator->compare($from, $to),
        ]);
    }
}
