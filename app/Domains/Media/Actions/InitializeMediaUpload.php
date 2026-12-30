<?php

namespace App\Domains\Media\Actions;

use App\Domains\Identity\Models\User;
use App\Domains\Media\Enums\MediaType;
use App\Domains\Media\Models\MediaUploadSession;
use App\Domains\Media\Services\MediaUploadLimits;
use App\Domains\Media\Services\MediaUploadStorage;
use App\Domains\Media\Support\DiskSpace;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class InitializeMediaUpload
{
    /**
     * @var array<string, list<string>>
     */
    private const EXTENSIONS = [
        'image' => ['jpg', 'jpeg', 'png', 'webp', 'gif'],
        'video' => ['mp4', 'webm'],
    ];

    public function __construct(
        private readonly MediaUploadLimits $limits,
        private readonly MediaUploadStorage $storage,
        private readonly PruneMediaUploadSessions $prune,
        private readonly DiskSpace $diskSpace,
    ) {}

    /**
     * @param array{
     *     type: string,
     *     name: string,
     *     size: int|string,
     *     mime?: string|null,
     *     chunk_size: int|string,
     *     total_chunks: int|string,
     *     checksum?: string|null
     * } $data
     * @return array{upload_id: string, chunk_size: int, total_chunks: int, expires_at: string}
     */
    public function handle(array $data, User $user): array
    {
        $type = MediaType::from($data['type']);
        $size = (int) $data['size'];
        $chunkSize = (int) $data['chunk_size'];
        $totalChunks = (int) $data['total_chunks'];
        $maximumBytes = $this->limits->maximumBytes($type);
        $maximumMb = $this->limits->megabytes($type);
        $extension = strtolower(pathinfo($data['name'], PATHINFO_EXTENSION));

        if ($type === MediaType::Document) {
            throw ValidationException::withMessages([
                'type' => __('media.upload_invalid_type'),
            ]);
        }

        if ($size > $maximumBytes) {
            throw ValidationException::withMessages([
                'size' => __('media.upload_too_large', ['limit' => $maximumMb]),
            ]);
        }

        if (! in_array($extension, self::EXTENSIONS[$type->value], true)) {
            throw ValidationException::withMessages([
                'name' => __('media.upload_invalid_extension'),
            ]);
        }

        if ($chunkSize < (int) config('media.min_chunk_bytes')
            || $chunkSize > (int) config('media.max_chunk_bytes')) {
            throw ValidationException::withMessages([
                'chunk_size' => __('media.upload_invalid_chunk_size'),
            ]);
        }

        $expectedChunks = (int) ceil($size / $chunkSize);

        if ($expectedChunks !== $totalChunks || $totalChunks > (int) config('media.max_chunks')) {
            throw ValidationException::withMessages([
                'total_chunks' => __('media.upload_invalid_chunk_count'),
            ]);
        }

        $this->prune->handle();

        $basePath = storage_path('app/private');
        $freeBytes = $this->diskSpace->freeBytes(is_dir($basePath) ? $basePath : dirname($basePath));
        $requiredBytes = ($size * 2) + (int) config('media.disk_safety_margin_bytes');

        // Hosts that hide free disk space (null) cannot be checked; the upload goes ahead.
        if ($freeBytes !== null && $freeBytes < $requiredBytes) {
            throw ValidationException::withMessages([
                'upload' => __('media.upload_insufficient_disk'),
            ]);
        }

        $id = (string) Str::uuid();
        $expiresAt = Carbon::now()->addHours((int) config('media.session_ttl_hours'));
        $session = DB::transaction(function () use (
            $user,
            $id,
            $type,
            $data,
            $size,
            $chunkSize,
            $totalChunks,
            $expiresAt,
        ): MediaUploadSession {
            DB::table('users')
                ->where('id', $user->getKey())
                ->lockForUpdate()
                ->first();

            $activeSessions = MediaUploadSession::query()
                ->where('user_id', $user->getKey())
                ->whereIn('status', [
                    MediaUploadSession::STATUS_PENDING,
                    MediaUploadSession::STATUS_ASSEMBLING,
                ])
                ->where('expires_at', '>', now())
                ->count();

            if ($activeSessions >= (int) config('media.max_active_sessions')) {
                throw ValidationException::withMessages([
                    'upload' => __('media.upload_too_many_active'),
                ]);
            }

            return MediaUploadSession::query()->create([
                'id' => $id,
                'user_id' => $user->getKey(),
                'type' => $type->value,
                'original_name' => basename(str_replace('\\', '/', $data['name'])),
                'declared_size' => $size,
                'chunk_size' => $chunkSize,
                'total_chunks' => $totalChunks,
                'received_chunks' => [],
                'status' => MediaUploadSession::STATUS_PENDING,
                'expires_at' => $expiresAt,
            ]);
        });

        try {
            $this->storage->ensureSessionDirectory($id);
        } catch (\Throwable $exception) {
            $session->delete();

            throw $exception;
        }

        return [
            'upload_id' => $id,
            'chunk_size' => $chunkSize,
            'total_chunks' => $totalChunks,
            'expires_at' => $expiresAt->toIso8601String(),
        ];
    }
}
