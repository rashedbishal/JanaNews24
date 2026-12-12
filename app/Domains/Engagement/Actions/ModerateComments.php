<?php

namespace App\Domains\Engagement\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Engagement\Enums\CommentStatus;
use App\Domains\Engagement\Models\Comment;
use App\Domains\Identity\Models\User;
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
            $this->moderate($lockedComment, $status, $note, $moderator);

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
            $comments = Comment::query()
                ->whereIn('id', $commentIds)
                ->orderBy('id')
                ->lockForUpdate()
                ->get();

            if ($comments->count() !== count(array_unique($commentIds))) {
                throw ValidationException::withMessages([
                    'comment_ids' => 'নির্বাচিত মন্তব্যগুলোর মধ্যে কিছু পাওয়া যায়নি।',
                ]);
            }

            foreach ($comments as $comment) {
                $this->moderate($comment, $status, $note, $moderator);
            }

            return $comments;
        });
    }

    private function moderate(Comment $comment, CommentStatus $status, ?string $note, User $moderator): void
    {
        $oldValues = [
            'status' => $comment->status->value,
            'moderation_note' => $comment->moderation_note,
        ];

        $comment->forceFill([
            'status' => $status,
            'moderated_by' => $moderator->getKey(),
            'moderated_at' => now(),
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
    }
}
