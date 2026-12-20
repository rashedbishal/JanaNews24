<?php

namespace App\Domains\Media\Http\Controllers\Admin;

use App\Domains\Identity\Models\User;
use App\Domains\Media\Http\Requests\Admin\MediaPickerRequest;
use App\Domains\Media\Models\Media;
use App\Domains\Media\Services\MediaUploadResource;
use Illuminate\Database\Eloquent\Builder;
use Symfony\Component\HttpFoundation\JsonResponse;

class MediaPickerController
{
    public function __invoke(
        MediaPickerRequest $request,
        MediaUploadResource $resource,
    ): JsonResponse {
        $filters = $request->validated();
        $user = $request->user('web');

        abort_unless($user instanceof User, 403);

        $items = Media::query()
            ->when(
                filled($filters['type'] ?? null),
                static fn (Builder $query) => $query->where('media_type', $filters['type']),
            )
            ->when(
                filled($filters['q'] ?? null),
                static function (Builder $query) use ($filters): void {
                    $search = trim((string) $filters['q']);
                    $query->where(static function (Builder $query) use ($search): void {
                        $query->where('original_name', 'like', "%{$search}%")
                            ->orWhere('alt_text', 'like', "%{$search}%")
                            ->orWhere('caption', 'like', "%{$search}%");
                    });
                },
            )
            ->latest('id')
            ->paginate(30)
            ->withQueryString()
            ->through(fn (Media $media): array => $resource->picker($media));

        return response()->json([
            ...$items->toArray(),
            'can_upload' => $user->hasPermission('media.upload'),
        ]);
    }
}
