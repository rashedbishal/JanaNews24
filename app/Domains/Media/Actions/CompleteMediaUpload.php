<?php

namespace App\Domains\Media\Actions;

use App\Domains\Identity\Models\User;
use App\Domains\Media\Enums\MediaType;
use App\Domains\Media\Models\Media;
use App\Domains\Media\Models\MediaUploadSession;
use App\Domains\Media\Services\MediaUploadLimits;
use App\Domains\Media\Services\MediaUploadResource;
use App\Domains\Media\Services\MediaUploadStorage;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Validation\ValidationException;
use RuntimeException;
use Throwable;

class CompleteMediaUpload
{
    public function __construct(
        private readonly MediaUploadLimits $limits,
        private readonly MediaUploadStorage $storage,
        private readonly StoreUploadedMedia $storeUploadedMedia,
        private readonly MediaUploadResource $resource,
    ) {}

    /**
     * @return array<string, mixed>
     */
    public function handle(User $user, string $id): array
    {
        $session = MediaUploadSession::query()->findOrFail($id);
        abort_unless($session->user_id === $user->getKey(), 404);

        if ($session->status === MediaUploadSession::STATUS_COMPLETED) {
            $media = Media::query()->find($session->media_id);
            if (! $media instanceof Media) {
                throw new RuntimeException('Completed media upload has no stored media record.');
            }

            return ['data' => $this->resource->picker($media)];
        }

        $assembledPath = null;
        $assemblyStarted = false;

        try {
            $session = DB::transaction(function () use ($user, $id): MediaUploadSession {
                $session = MediaUploadSession::query()->lockForUpdate()->findOrFail($id);
                abort_unless($session->user_id === $user->getKey(), 404);

                if ($session->status === MediaUploadSession::STATUS_COMPLETED) {
                    return $session;
                }

                if ($session->expires_at->isPast()) {
                    throw ValidationException::withMessages([
                        'upload' => __('media.upload_session_expired'),
                    ]);
                }

                if ($session->status !== MediaUploadSession::STATUS_PENDING) {
                    throw ValidationException::withMessages([
                        'upload' => __('media.upload_session_not_pending'),
                    ]);
                }

                $received = $session->received_chunks ?? [];
                $expectedIndexes = range(0, $session->total_chunks - 1);
                sort($received, SORT_NUMERIC);

                if ($received !== $expectedIndexes) {
                    throw ValidationException::withMessages([
                        'upload' => __('media.upload_chunks_missing'),
                    ]);
                }

                foreach ($expectedIndexes as $index) {
                    $path = $this->storage->chunk($session->id, $index);
                    $expectedSize = $index === $session->total_chunks - 1
                        ? $session->declared_size - ($session->chunk_size * ($session->total_chunks - 1))
                        : $session->chunk_size;

                    if (! is_file($path) || filesize($path) !== $expectedSize) {
                        throw ValidationException::withMessages([
                            'upload' => __('media.upload_chunks_missing'),
                        ]);
                    }
                }

                $session->forceFill(['status' => MediaUploadSession::STATUS_ASSEMBLING])->save();

                return $session;
            });

            $assemblyStarted = $session->status === MediaUploadSession::STATUS_ASSEMBLING;

            if ($session->status === MediaUploadSession::STATUS_COMPLETED) {
                $media = Media::query()->find($session->media_id);
                if (! $media instanceof Media) {
                    throw new RuntimeException('Completed media upload has no stored media record.');
                }

                return ['data' => $this->resource->picker($media)];
            }

            $mediaType = MediaType::from($session->type);
            if ($session->declared_size > $this->limits->maximumBytes($mediaType)) {
                throw ValidationException::withMessages([
                    'size' => __('media.upload_too_large', [
                        'limit' => $this->limits->megabytes($mediaType),
                    ]),
                ]);
            }

            $directory = $this->storage->directory($session->id);
            $assembledPath = $directory.DIRECTORY_SEPARATOR.'assembled.tmp';
            $output = fopen($assembledPath, 'xb');

            if (! is_resource($output)) {
                throw new RuntimeException('Could not create the assembled media file.');
            }

            $assembledBytes = 0;
            try {
                for ($index = 0; $index < $session->total_chunks; $index++) {
                    $input = fopen($this->storage->chunk($session->id, $index), 'rb');

                    if (! is_resource($input)) {
                        throw new RuntimeException("Could not open upload chunk {$index}.");
                    }

                    try {
                        $copied = stream_copy_to_stream($input, $output);
                    } finally {
                        fclose($input);
                    }

                    if (! is_int($copied)) {
                        throw new RuntimeException("Could not stream upload chunk {$index}.");
                    }

                    $assembledBytes += $copied;
                }

                fflush($output);
            } finally {
                fclose($output);
            }

            if ($assembledBytes !== $session->declared_size || filesize($assembledPath) !== $session->declared_size) {
                throw ValidationException::withMessages([
                    'upload' => __('media.upload_size_mismatch'),
                ]);
            }

            $uploadedFile = new UploadedFile(
                $assembledPath,
                $session->original_name,
                null,
                UPLOAD_ERR_OK,
                true,
            );
            $media = $this->storeUploadedMedia->handle($uploadedFile, $user, $mediaType);

            DB::transaction(function () use ($id, $user, $media): void {
                $session = MediaUploadSession::query()->lockForUpdate()->findOrFail($id);
                abort_unless($session->user_id === $user->getKey(), 404);
                $session->forceFill([
                    'status' => MediaUploadSession::STATUS_COMPLETED,
                    'media_id' => $media->getKey(),
                ])->save();
            });

            $this->storage->removeSessionDirectory($id);

            return ['data' => $this->resource->picker($media)];
        } catch (Throwable $exception) {
            Log::warning('Chunked media upload completion failed.', [
                'upload_id' => $id,
                'user_id' => $user->getKey(),
                'exception' => $exception,
            ]);
            if ($assemblyStarted) {
                $this->markFailed($id, $user);
                $this->storage->removeSessionDirectory($id);
            }

            if ($exception instanceof ValidationException) {
                throw $exception;
            }

            throw ValidationException::withMessages([
                'upload' => __('media.upload_complete_failed'),
            ]);
        } finally {
            if (is_string($assembledPath) && is_file($assembledPath) && ! unlink($assembledPath)) {
                Log::error('Failed to remove assembled media upload temporary file.', [
                    'upload_id' => $id,
                    'path' => $assembledPath,
                ]);
            }
        }
    }

    private function markFailed(string $id, User $user): void
    {
        MediaUploadSession::query()
            ->whereKey($id)
            ->where('user_id', $user->getKey())
            ->whereNotIn('status', [
                MediaUploadSession::STATUS_COMPLETED,
                MediaUploadSession::STATUS_ASSEMBLING,
            ])
            ->update(['status' => MediaUploadSession::STATUS_FAILED]);

        MediaUploadSession::query()
            ->whereKey($id)
            ->where('user_id', $user->getKey())
            ->where('status', MediaUploadSession::STATUS_ASSEMBLING)
            ->update(['status' => MediaUploadSession::STATUS_FAILED]);
    }
}
