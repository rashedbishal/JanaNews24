<?php

namespace App\Domains\Media\Actions;

use App\Domains\Media\Models\MediaUploadSession;
use App\Domains\Media\Services\MediaUploadStorage;
use Illuminate\Support\Facades\DB;
use RuntimeException;

class PruneMediaUploadSessions
{
    public function __construct(private readonly MediaUploadStorage $storage) {}

    /**
     * @return array{sessions: int, directories: int}
     */
    public function handle(bool $failedOnly = false): array
    {
        $staleAssemblyCutoff = now()->subMinutes(
            (int) config('media.assembly_timeout_minutes'),
        );
        $query = MediaUploadSession::query()
            ->when(
                $failedOnly,
                static fn ($query) => $query->where('status', MediaUploadSession::STATUS_FAILED),
                static fn ($query) => $query->where(static function ($query) use ($staleAssemblyCutoff): void {
                    $query->whereIn('status', [
                        MediaUploadSession::STATUS_FAILED,
                        MediaUploadSession::STATUS_EXPIRED,
                    ])->orWhere('expires_at', '<=', now())
                        ->orWhere(static function ($query) use ($staleAssemblyCutoff): void {
                            $query->where('status', MediaUploadSession::STATUS_ASSEMBLING)
                                ->where('updated_at', '<=', $staleAssemblyCutoff);
                        });
                }),
            );
        $ids = $query->pluck('id');
        $removedSessions = 0;

        foreach ($ids as $id) {
            $removedId = DB::transaction(function () use (
                $failedOnly,
                $id,
                $staleAssemblyCutoff,
            ): ?string {
                $session = MediaUploadSession::query()->lockForUpdate()->find($id);

                if (! $session instanceof MediaUploadSession) {
                    return null;
                }

                $eligible = $failedOnly
                    ? $session->status === MediaUploadSession::STATUS_FAILED
                    : in_array($session->status, [
                        MediaUploadSession::STATUS_FAILED,
                        MediaUploadSession::STATUS_EXPIRED,
                    ], true)
                        || $session->expires_at->isPast()
                        || (
                            $session->status === MediaUploadSession::STATUS_ASSEMBLING
                            && $session->updated_at?->lessThanOrEqualTo($staleAssemblyCutoff)
                        );

                if (! $eligible) {
                    return null;
                }

                $removedId = $session->id;
                $session->delete();

                return $removedId;
            });

            if ($removedId !== null) {
                $this->storage->removeSessionDirectory($removedId);
                $removedSessions++;
            }
        }

        return [
            'sessions' => $removedSessions,
            'directories' => $this->removeOrphanDirectories($failedOnly),
        ];
    }

    private function removeOrphanDirectories(bool $failedOnly): int
    {
        if ($failedOnly || ! is_dir($this->storage->root())) {
            return 0;
        }

        $directories = glob($this->storage->root().DIRECTORY_SEPARATOR.'*', GLOB_ONLYDIR);

        if (! is_array($directories)) {
            throw new RuntimeException('Could not inspect orphaned media upload directories.');
        }

        $olderThan = now()->subHours((int) config('media.session_ttl_hours'))->getTimestamp();
        $removed = 0;

        foreach ($directories as $directory) {
            $id = basename($directory);

            if (
                preg_match('/\A[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\z/i', $id) !== 1
                || ! is_dir($directory)
                || (filemtime($directory) ?: time()) > $olderThan
                || MediaUploadSession::query()->whereKey($id)->exists()
            ) {
                continue;
            }

            $this->storage->removeSessionDirectory($id);
            $removed++;
        }

        return $removed;
    }
}
