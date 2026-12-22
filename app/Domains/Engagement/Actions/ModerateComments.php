<?php

namespace App\Domains\Engagement\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Engagement\Enums\CommentStatus;
use App\Domains\Engagement\Models\Comment;
use App\Domains\Identity\Models\User;
use DateTimeInterface;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ModerateComments
{
    public function __construct(private readonly AuditLogger $auditLogger) {}

    public function handle(Comment $comment, CommentStatus $status, ?string $note, User $moderator): Comment
    {
        return DB::transaction(function () use ($comment, $status, $note, $moderator): Comment {
            $lockedComment = Comment::query()->whereKey($comment->getKey())->lockForUpdate()->firstOrFail();
            $this->moderate($lockedComment, $status, $note, $moderator, now());

            return $lockedComment->refresh();
        });
    }

    /**
     * @param  list<int>  $commentIds
     * @return Collection<int, Comment>
     */
    public function handleMany(array $commentIds, CommentStatus $status, ?string $note, User $moderator): Collection
    {
        return DB::transaction(function () use ($commentIds, $status, $note, $moderator): Collection {
            $commentIds = array_values(array_unique($commentIds));
            sort($commentIds, SORT_NUMERIC);

            if ($commentIds === []) {
                throw ValidationException::withMessages([
                    'ids' => __('comments.bulk_ids_missing'),
                ]);
            }

            $comments = new Collection;
            foreach (array_chunk($commentIds, 500) as $chunk) {
                $comments = $comments->merge(
                    Comment::query()
                        ->whereIn('id', $chunk)
                        ->orderBy('id')
                        ->lockForUpdate()
                        ->get(),
                );
            }

            if ($comments->count() !== count($commentIds)) {
                throw ValidationException::withMessages([
                    'ids' => __('comments.bulk_ids_missing'),
                ]);
            }

            $moderatedAt = now();
            $changed = new Collection;
            foreach ($comments as $comment) {
                if ($this->moderate($comment, $status, $note, $moderator, $moderatedAt)) {
                    $changed->push($comment);
                }
            }

            return $changed;
        });
    }

    private function moderate(
        Comment $comment,
        CommentStatus $status,
        ?string $note,
        User $moderator,
        DateTimeInterface $moderatedAt,
    ): bool {
        $oldValues = [
            'status' => $comment->status->value,
            'moderation_note' => $comment->moderation_note,
        ];

        if ($comment->status === $status && $comment->moderation_note === $note) {
            return false;
        }

        $comment->forceFill([
            'status' => $status,
            'moderated_by' => $moderator->getKey(),
            'moderated_at' => $moderatedAt,
            'moderation_note' => $note,
        ])->save();

        $this->auditLogger->log(
            'comment.moderated',
            $comment,
            $oldValues,
            [
                'status' => $comment->status->value,
                'moderation_note' => $comment->moderation_note,
            ],
        );

        return true;
    }
}
