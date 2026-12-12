<?php

namespace App\Domains\Engagement\Actions;

use App\Domains\Editorial\Models\Article;
use App\Domains\Engagement\Enums\CommentStatus;
use App\Domains\Engagement\Models\Comment;
use App\Domains\Readers\Models\Reader;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class SubmitComment
{
    public function handle(
        Article $article,
        string $body,
        ?Reader $reader,
        ?string $guestName,
        ?string $guestEmail,
        ?int $parentId,
        string $ipHash,
        ?string $userAgent,
    ): Comment {
        return DB::transaction(function () use (
            $article,
            $body,
            $reader,
            $guestName,
            $guestEmail,
            $parentId,
            $ipHash,
            $userAgent,
        ): Comment {
            if ($parentId !== null) {
                $parent = Comment::query()->whereKey($parentId)->lockForUpdate()->first();

                if (
                    ! $parent instanceof Comment
                    || (int) $parent->article_id !== (int) $article->getKey()
                    || $parent->status !== CommentStatus::Approved
                    || $parent->parent_id !== null
                ) {
                    throw ValidationException::withMessages([
                        'parent_id' => 'শুধু প্রকাশিত মন্তব্যের সরাসরি উত্তর দেওয়া যাবে।',
                    ]);
                }
            }

            return $article->comments()->create([
                'parent_id' => $parentId,
                'reader_id' => $reader?->getKey(),
                'guest_name' => $reader === null ? $guestName : null,
                'guest_email' => $reader === null ? $guestEmail : null,
                'body' => $body,
                'status' => CommentStatus::Pending,
                'ip_hash' => $ipHash,
                'user_agent' => $userAgent === null ? null : mb_substr($userAgent, 0, 500),
            ]);
        });
    }
}
