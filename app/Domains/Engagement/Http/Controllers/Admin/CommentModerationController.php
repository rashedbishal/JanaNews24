<?php

namespace App\Domains\Engagement\Http\Controllers\Admin;

use App\Domains\Engagement\Actions\ModerateComments;
use App\Domains\Engagement\Enums\CommentStatus;
use App\Domains\Engagement\Models\Comment;
use App\Domains\Identity\Models\User;
use App\Domains\Readers\Models\Reader;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class CommentModerationController
{
    public function index(Request $request): Response
    {
        $filters = $request->validate([
            'status' => ['nullable', 'string', Rule::in(['all', ...array_column(CommentStatus::cases(), 'value')])],
            'search' => ['nullable', 'string', 'max:100'],
            'article_id' => ['nullable', 'integer', 'exists:articles,id'],
        ]);
        $status = (string) ($filters['status'] ?? CommentStatus::Pending->value);
        $search = trim((string) ($filters['search'] ?? ''));
        $articleId = isset($filters['article_id']) ? (int) $filters['article_id'] : null;

        $comments = Comment::query()
            ->with(['article:id,title', 'reader:id,name', 'moderator:id,name', 'parent:id,body'])
            ->when($status !== 'all', static fn (Builder $query): Builder => $query->where('status', $status))
            ->when($articleId !== null, static fn (Builder $query): Builder => $query->where('article_id', $articleId))
            ->when($search !== '', static function (Builder $query) use ($search): void {
                $query->where(static function (Builder $query) use ($search): void {
                    $query->where('body', 'like', "%{$search}%")
                        ->orWhere('guest_name', 'like', "%{$search}%")
                        ->orWhere('guest_email', 'like', "%{$search}%")
                        ->orWhereHas('reader', static fn (Builder $reader): Builder => $reader->where('name', 'like', "%{$search}%"))
                        ->orWhereHas('article', static fn (Builder $article): Builder => $article->where('title', 'like', "%{$search}%"));
                });
            })
            ->latest('id')
            ->paginate(25)
            ->withQueryString()
            ->through(fn (Comment $comment): array => [
                'id' => (int) $comment->getKey(),
                'article_id' => (int) $comment->article_id,
                'article_title' => $comment->article->title,
                'parent_id' => $comment->parent_id === null ? null : (int) $comment->parent_id,
                'parent_excerpt' => $comment->parent === null ? null : mb_substr($comment->parent->body, 0, 180),
                'name' => $this->commenterName($comment),
                'email' => $comment->guest_email,
                'body' => $comment->body,
                'status' => $comment->status->value,
                'status_label' => $comment->status->label(),
                'moderation_note' => $comment->moderation_note,
                'moderator_name' => $comment->moderator?->name,
                'created_at' => $comment->created_at?->toIso8601String(),
            ]);

        $counts = Comment::query()
            ->selectRaw('status, COUNT(*) AS aggregate')
            ->groupBy('status')
            ->pluck('aggregate', 'status')
            ->all();

        return Inertia::render('admin/comments/index', [
            'comments' => $comments,
            'filters' => [
                'status' => $status,
                'search' => $search,
                'article_id' => $articleId,
            ],
            'counts' => [
                'all' => array_sum($counts),
                ...array_combine(
                    array_map(static fn (CommentStatus $commentStatus): string => $commentStatus->value, CommentStatus::cases()),
                    array_map(
                        static fn (CommentStatus $commentStatus): int => (int) ($counts[$commentStatus->value] ?? 0),
                        CommentStatus::cases(),
                    ),
                ),
            ],
            'statuses' => array_map(static fn (CommentStatus $commentStatus): array => [
                'value' => $commentStatus->value,
                'label' => $commentStatus->label(),
            ], CommentStatus::cases()),
        ]);
    }

    public function update(Request $request, Comment $comment, ModerateComments $moderateComments): RedirectResponse
    {
        $validated = $request->validate([
            'status' => ['required', 'string', Rule::in([
                CommentStatus::Approved->value,
                CommentStatus::Rejected->value,
                CommentStatus::Spam->value,
                CommentStatus::Hidden->value,
            ])],
            'note' => ['nullable', 'string', 'max:500'],
        ]);
        $moderator = $request->user();
        abort_unless($moderator instanceof User, 403);

        $moderateComments->handle(
            $comment,
            CommentStatus::from((string) $validated['status']),
            isset($validated['note']) ? (string) $validated['note'] : null,
            $moderator,
        );

        return back()->with('success', 'মন্তব্যের অবস্থা হালনাগাদ হয়েছে।');
    }

    public function bulk(Request $request, ModerateComments $moderateComments): RedirectResponse
    {
        $validated = $request->validate([
            'comment_ids' => ['required', 'array', 'min:1', 'max:100'],
            'comment_ids.*' => ['required', 'integer', 'distinct', 'exists:comments,id'],
            'status' => ['required', 'string', Rule::in([
                CommentStatus::Approved->value,
                CommentStatus::Rejected->value,
                CommentStatus::Spam->value,
                CommentStatus::Hidden->value,
            ])],
            'note' => ['nullable', 'string', 'max:500'],
        ]);
        $moderator = $request->user();
        abort_unless($moderator instanceof User, 403);

        $updated = $moderateComments->handleMany(
            array_values(array_map('intval', $validated['comment_ids'])),
            CommentStatus::from((string) $validated['status']),
            isset($validated['note']) ? (string) $validated['note'] : null,
            $moderator,
        );

        return back()->with('success', $updated->count().'টি মন্তব্য হালনাগাদ হয়েছে।');
    }

    private function commenterName(Comment $comment): string
    {
        $reader = $comment->getRelationValue('reader');

        return $reader instanceof Reader ? $reader->name : ($comment->guest_name ?? 'পাঠক');
    }
}
