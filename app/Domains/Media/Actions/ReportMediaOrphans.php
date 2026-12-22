<?php

namespace App\Domains\Media\Actions;

use Illuminate\Support\Facades\DB;

class ReportMediaOrphans
{
    /**
     * @return array{
     *     article_media: list<array{id: int, article_id: int, media_id: int|null, external_video_id: int|null, deleted_media: bool, deleted_video: bool}>,
     *     completed_upload_sessions: list<array{id: string, user_id: int, media_id: int}>
     * }
     */
    public function handle(): array
    {
        $articleMedia = DB::table('article_media as article_media')
            ->leftJoin('media', 'media.id', '=', 'article_media.media_id')
            ->leftJoin('external_videos', 'external_videos.id', '=', 'article_media.external_video_id')
            ->where(function ($query): void {
                $query->whereNotNull('media.deleted_at')
                    ->orWhereNotNull('external_videos.deleted_at');
            })
            ->select([
                'article_media.id',
                'article_media.article_id',
                'article_media.media_id',
                'article_media.external_video_id',
                'media.deleted_at as deleted_media_at',
                'external_videos.deleted_at as deleted_video_at',
            ])
            ->orderBy('article_media.id')
            ->get()
            ->map(static fn (object $row): array => [
                'id' => (int) $row->id,
                'article_id' => (int) $row->article_id,
                'media_id' => $row->media_id === null ? null : (int) $row->media_id,
                'external_video_id' => $row->external_video_id === null
                    ? null
                    : (int) $row->external_video_id,
                'deleted_media' => $row->deleted_media_at !== null,
                'deleted_video' => $row->deleted_video_at !== null,
            ])
            ->all();

        $completedSessions = DB::table('media_upload_sessions as sessions')
            ->join('media', 'media.id', '=', 'sessions.media_id')
            ->where('sessions.status', 'completed')
            ->whereNotNull('media.deleted_at')
            ->select([
                'sessions.id',
                'sessions.user_id',
                'sessions.media_id',
            ])
            ->orderBy('sessions.id')
            ->get()
            ->map(static fn (object $row): array => [
                'id' => (string) $row->id,
                'user_id' => (int) $row->user_id,
                'media_id' => (int) $row->media_id,
            ])
            ->all();

        return [
            'article_media' => array_values($articleMedia),
            'completed_upload_sessions' => array_values($completedSessions),
        ];
    }
}
