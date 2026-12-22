<?php

namespace App\Domains\Media\Http\Controllers\Admin;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Identity\Models\User;
use App\Domains\Media\Actions\DeleteMedia;
use App\Domains\Media\Actions\StoreUploadedMedia;
use App\Domains\Media\Enums\MediaType;
use App\Domains\Media\Http\Requests\Admin\MediaIndexRequest;
use App\Domains\Media\Http\Requests\Admin\MediaUpdateRequest;
use App\Domains\Media\Http\Requests\Admin\MediaUploadRequest;
use App\Domains\Media\Models\Media;
use App\Domains\Media\Services\MediaUploadResource;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class MediaController
{
    public function index(MediaIndexRequest $request): Response
    {
        $filters = $request->validated();
        $user = $request->user('web');

        abort_unless($user instanceof User, 403);

        $canUpload = $user->hasPermission('media.upload');
        $canEdit = $user->hasPermission('media.edit');
        $canDelete = $user->hasPermission('media.delete');
        $media = Media::query()
            ->with('uploader:id,name')
            ->when(
                filled($filters['type'] ?? null),
                static fn (Builder $query) => $query->where('media_type', $filters['type']),
            )
            ->when(
                filled($filters['search'] ?? null),
                static function (Builder $query) use ($filters): void {
                    $search = trim((string) $filters['search']);
                    $query->where(static function (Builder $query) use ($search): void {
                        $query->where('original_name', 'like', "%{$search}%")
                            ->orWhere('alt_text', 'like', "%{$search}%")
                            ->orWhere('caption', 'like', "%{$search}%");
                    });
                },
            )
            ->latest('id')
            ->paginate(24)
            ->withQueryString()
            ->through(fn (Media $item): array => $this->serializeMedia($item, $canEdit));

        return Inertia::render('admin/media/index', [
            'media' => $media,
            'filters' => [
                'type' => $filters['type'] ?? '',
                'search' => $filters['search'] ?? '',
            ],
            'mediaTypes' => $this->mediaTypes(),
            'canUpload' => $canUpload,
            'canDelete' => $canDelete,
        ]);
    }

    public function store(
        MediaUploadRequest $request,
        StoreUploadedMedia $storeUploadedMedia,
        MediaUploadResource $resource,
    ): JsonResponse|RedirectResponse {
        $files = $request->validated('files');

        if (! is_array($files)) {
            throw ValidationException::withMessages([
                'files' => __('media.files_required'),
            ]);
        }

        $authenticatedUser = $request->user();

        if (! $authenticatedUser instanceof User) {
            abort(401);
        }

        $type = MediaType::from($request->validated('type'));
        $uploaded = 0;
        $duplicates = 0;
        $mediaItems = [];

        foreach (array_values($files) as $index => $file) {
            if (! $file instanceof UploadedFile) {
                throw ValidationException::withMessages([
                    "files.{$index}" => __('media.file_invalid'),
                ]);
            }

            $media = $storeUploadedMedia->handle(
                $file,
                $authenticatedUser,
                $type,
                "files.{$index}",
            );
            $uploaded++;
            $duplicates += $media->wasRecentlyCreated ? 0 : 1;
            $mediaItems[] = $resource->picker($media);
        }

        $message = $duplicates === 0
            ? __('media.uploaded_count', ['count' => $uploaded])
            : __('media.processed_with_duplicates', [
                'uploaded' => $uploaded,
                'duplicates' => $duplicates,
            ]);

        if ($request->expectsJson()) {
            return response()->json([
                'message' => $message,
                'uploaded' => $uploaded,
                'duplicates' => $duplicates,
                'data' => $mediaItems,
            ]);
        }

        return back()->with('success', $message);
    }

    public function update(
        MediaUpdateRequest $request,
        Media $media,
        AuditLogger $auditLogger,
    ): RedirectResponse {
        $user = $request->user();

        if (! $user instanceof User) {
            abort(401);
        }

        $values = $request->validated();
        $oldValues = [
            'alt_text' => $media->alt_text,
            'caption' => $media->caption,
            'credit' => $media->credit,
        ];

        DB::transaction(function () use ($auditLogger, $media, $oldValues, $values): void {
            $media->fill($values)->save();

            $auditLogger->log(
                'media.metadata_updated',
                $media,
                $oldValues,
                [
                    'alt_text' => $media->alt_text,
                    'caption' => $media->caption,
                    'credit' => $media->credit,
                ],
            );
        });

        return to_route('admin.media.index')->with('success', __('media.metadata_updated'));
    }

    public function destroy(Media $media, DeleteMedia $deleteMedia): RedirectResponse
    {
        $deleteMedia->handle($media);

        return to_route('admin.media.index')->with('success', __('media.deleted'));
    }

    /**
     * @return array<string, mixed>
     */
    private function serializeMedia(Media $media, bool $canEdit): array
    {
        $variants = [];

        foreach ($media->variants ?? [] as $width => $path) {
            if (! ctype_digit((string) $width)) {
                continue;
            }

            $variants[(string) $width] = $media->urlForPath($path);
        }

        $type = MediaType::from((string) $media->getRawOriginal('media_type'));

        return [
            'id' => (int) $media->getKey(),
            'url' => $media->url,
            'variants' => $variants,
            'original_name' => $media->original_name,
            'file_name' => $media->file_name,
            'media_type' => $type->value,
            'type_label' => $type->label(),
            'mime_type' => $media->mime_type,
            'file_size' => $media->file_size,
            'width' => $media->width,
            'height' => $media->height,
            'alt_text' => $media->alt_text,
            'caption' => $media->caption,
            'credit' => $media->credit,
            'uploader_name' => $media->uploader?->name,
            'can_edit' => $canEdit,
            'created_at' => $media->created_at?->toIso8601String(),
        ];
    }

    /**
     * @return list<array{value: string, label: string}>
     */
    private function mediaTypes(): array
    {
        return array_map(
            static fn (MediaType $type): array => [
                'value' => $type->value,
                'label' => $type->label(),
            ],
            MediaType::cases(),
        );
    }
}
