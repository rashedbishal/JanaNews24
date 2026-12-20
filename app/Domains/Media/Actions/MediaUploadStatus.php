<?php

namespace App\Domains\Media\Actions;

use App\Domains\Identity\Models\User;
use App\Domains\Media\Models\Media;
use App\Domains\Media\Models\MediaUploadSession;
use App\Domains\Media\Services\MediaUploadResource;
use App\Domains\Media\Services\MediaUploadStorage;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class MediaUploadStatus
{
    public function __construct(
        private readonly MediaUploadStorage $storage,
        private readonly MediaUploadResource $resource,
    ) {}

    /**
     * @return array<string, mixed>
     */
    public function handle(User $user, string $id): array
    {
        $session = DB::transaction(function () use ($user, $id): MediaUploadSession {
            $session = MediaUploadSession::query()->lockForUpdate()->findOrFail($id);
            abort_unless($session->user_id === $user->getKey(), 404);

            return $session;
        });

        if (
            $session->status === MediaUploadSession::STATUS_PENDING
            && $session->expires_at->isPast()
        ) {
            $session->forceFill(['status' => MediaUploadSession::STATUS_EXPIRED])->save();
            $this->storage->removeSessionDirectory($session->id);

            throw ValidationException::withMessages([
                'upload' => __('media.upload_session_expired'),
            ]);
        }

        return [
            'upload_id' => $session->id,
            'status' => $session->status,
            'received' => $session->received_chunks ?? [],
            'remaining' => max(0, $session->total_chunks - count($session->received_chunks ?? [])),
            'media_id' => $session->media_id,
            'chunk_size' => $session->chunk_size,
            'total_chunks' => $session->total_chunks,
            'declared_size' => $session->declared_size,
            'data' => $session->status === MediaUploadSession::STATUS_COMPLETED
                && ($media = Media::query()->find($session->media_id)) instanceof Media
                    ? $this->resource->picker($media)
                    : null,
        ];
    }
}
