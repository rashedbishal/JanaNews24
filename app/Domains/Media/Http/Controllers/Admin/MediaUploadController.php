<?php

namespace App\Domains\Media\Http\Controllers\Admin;

use App\Domains\Identity\Models\User;
use App\Domains\Media\Actions\CancelMediaUpload;
use App\Domains\Media\Actions\CompleteMediaUpload;
use App\Domains\Media\Actions\InitializeMediaUpload;
use App\Domains\Media\Actions\MediaUploadStatus;
use App\Domains\Media\Actions\StoreMediaUploadChunk;
use App\Domains\Media\Http\Requests\Admin\InitializeMediaUploadRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MediaUploadController
{
    public function store(
        InitializeMediaUploadRequest $request,
        InitializeMediaUpload $initialize,
    ): JsonResponse {
        return response()->json(
            $initialize->handle($request->uploadData(), $this->user($request)),
            201,
        );
    }

    public function chunk(
        Request $request,
        string $upload,
        int $index,
        StoreMediaUploadChunk $storeChunk,
    ): JsonResponse {
        return response()->json(
            $storeChunk->handle($request, $this->user($request), $upload, $index),
        );
    }

    public function show(
        Request $request,
        string $upload,
        MediaUploadStatus $status,
    ): JsonResponse {
        return response()->json($status->handle($this->user($request), $upload));
    }

    public function complete(
        Request $request,
        string $upload,
        CompleteMediaUpload $complete,
    ): JsonResponse {
        return response()->json(
            $complete->handle($this->user($request), $upload),
        );
    }

    public function destroy(
        Request $request,
        string $upload,
        CancelMediaUpload $cancel,
    ): JsonResponse {
        $cancel->handle($this->user($request), $upload);

        return response()->json(['cancelled' => true]);
    }

    private function user(Request $request): User
    {
        $user = $request->user('web');

        abort_unless($user instanceof User, 401);

        return $user;
    }
}
