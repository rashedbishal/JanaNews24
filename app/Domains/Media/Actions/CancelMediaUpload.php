<?php

namespace App\Domains\Media\Actions;

use App\Domains\Identity\Models\User;
use App\Domains\Media\Models\MediaUploadSession;
use App\Domains\Media\Services\MediaUploadStorage;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class CancelMediaUpload
{
    public function __construct(private readonly MediaUploadStorage $storage) {}

    public function handle(User $user, string $id): void
    {
        $removedId = DB::transaction(function () use ($user, $id): string {
            $session = MediaUploadSession::query()->lockForUpdate()->findOrFail($id);
            abort_unless($session->user_id === $user->getKey(), 404);

            if ($session->status === MediaUploadSession::STATUS_ASSEMBLING) {
                throw ValidationException::withMessages([
                    'upload' => __('media.upload_cannot_cancel_assembling'),
                ]);
            }

            $removedId = $session->id;
            $session->delete();

            return $removedId;
        });

        $this->storage->removeSessionDirectory($removedId);
    }
}
