<?php

namespace App\Domains\Media\Actions;

use App\Domains\Identity\Models\User;
use App\Domains\Media\Models\MediaUploadSession;
use App\Domains\Media\Services\MediaUploadStorage;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use RuntimeException;

class StoreMediaUploadChunk
{
    public function __construct(private readonly MediaUploadStorage $storage) {}

    /**
     * @return array{received: int, remaining: int}
     */
    public function handle(Request $request, User $user, string $id, int $index): array
    {
        $session = MediaUploadSession::query()->findOrFail($id);
        abort_unless($session->user_id === $user->getKey(), 404);
        $this->assertPending($session);

        if ($index < 0 || $index >= $session->total_chunks) {
            throw ValidationException::withMessages([
                'index' => __('media.upload_invalid_chunk_index'),
            ]);
        }

        $this->storage->ensureSessionDirectory($session->id);
        $targetPath = $this->storage->chunk($session->id, $index);
        $temporaryPath = null;

        try {
            $input = $request->file('chunk')?->getPathname();
            $source = is_string($input) ? fopen($input, 'rb') : $request->getContent(true);

            if (! is_resource($source)) {
                throw ValidationException::withMessages([
                    'chunk' => __('media.upload_chunk_missing'),
                ]);
            }

            $temporaryPath = $targetPath.'.'.Str::random(12).'.tmp';
            $destination = fopen($temporaryPath, 'xb');

            if (! is_resource($destination)) {
                fclose($source);
                throw new RuntimeException('Could not create a temporary upload chunk file.');
            }

            try {
                $copied = stream_copy_to_stream(
                    $source,
                    $destination,
                    $this->expectedSize($session, $index) + 1,
                );
                fflush($destination);
            } finally {
                fclose($source);
                fclose($destination);
            }

            if ($copied !== $this->expectedSize($session, $index)) {
                throw ValidationException::withMessages([
                    'chunk' => __('media.upload_chunk_wrong_size'),
                ]);
            }

            return DB::transaction(function () use (
                $user,
                $id,
                $index,
                $targetPath,
                &$temporaryPath,
            ): array {
                $session = $this->ownedSession($id, $user);
                $this->assertPending($session);

                if ($index >= $session->total_chunks) {
                    throw ValidationException::withMessages([
                        'index' => __('media.upload_invalid_chunk_index'),
                    ]);
                }

                $receivedChunks = $session->received_chunks ?? [];
                if (in_array($index, $receivedChunks, true)) {
                    $existingHash = hash_file('sha256', $targetPath);
                    $incomingHash = hash_file('sha256', $temporaryPath);

                    if (
                        ! is_string($existingHash)
                        || ! is_string($incomingHash)
                        || ! hash_equals($existingHash, $incomingHash)
                    ) {
                        throw ValidationException::withMessages([
                            'chunk' => __('media.upload_chunk_conflict'),
                        ]);
                    }

                    if (! unlink($temporaryPath)) {
                        throw new RuntimeException('Could not remove a duplicate upload chunk.');
                    }
                    $temporaryPath = null;

                    return [
                        'received' => count($receivedChunks),
                        'remaining' => $session->total_chunks - count($receivedChunks),
                    ];
                }

                if (! rename($temporaryPath, $targetPath)) {
                    throw new RuntimeException('Could not atomically store the uploaded chunk.');
                }
                $temporaryPath = null;

                $received = array_values(array_unique([
                    ...$receivedChunks,
                    $index,
                ]));
                sort($received, SORT_NUMERIC);
                $session->forceFill(['received_chunks' => $received])->save();

                return [
                    'received' => count($received),
                    'remaining' => $session->total_chunks - count($received),
                ];
            });
        } finally {
            if (is_string($temporaryPath) && is_file($temporaryPath) && ! unlink($temporaryPath)) {
                throw new RuntimeException('Could not remove a temporary upload chunk.');
            }
        }
    }

    private function ownedSession(string $id, User $user): MediaUploadSession
    {
        $session = MediaUploadSession::query()->lockForUpdate()->findOrFail($id);
        abort_unless($session->user_id === $user->getKey(), 404);

        return $session;
    }

    private function assertPending(MediaUploadSession $session): void
    {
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
    }

    private function expectedSize(MediaUploadSession $session, int $index): int
    {
        return $index === $session->total_chunks - 1
            ? $session->declared_size - ($session->chunk_size * ($session->total_chunks - 1))
            : $session->chunk_size;
    }
}
