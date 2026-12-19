<?php

namespace App\Domains\Media\Http\Controllers\Admin;

use App\Domains\Identity\Models\User;
use App\Domains\Media\Enums\MediaType;
use App\Domains\Media\Http\Requests\Admin\MediaPickerRequest;
use App\Domains\Media\Models\Media;
use Illuminate\Database\Eloquent\Builder;
use Symfony\Component\HttpFoundation\JsonResponse;

class MediaPickerController
{
    public function __invoke(MediaPickerRequest $request): JsonResponse
    {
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
            ->through(static function (Media $media): array {
                return [
                    'id' => (int) $media->getKey(),
                    'url' => $media->url,
                    'variants' => $media->variantUrls(),
                    'alt' => $media->alt_text,
                    'caption' => $media->caption,
                    'credit' => $media->credit,
                    'width' => $media->width,
                    'height' => $media->height,
                    'media_type' => MediaType::from(
                        (string) $media->getRawOriginal('media_type'),
                    )->value,
                    'original_name' => $media->original_name,
                ];
            });

        return response()->json([
            ...$items->toArray(),
            'can_upload' => $user->hasPermission('media.upload'),
        ]);
    }
}
