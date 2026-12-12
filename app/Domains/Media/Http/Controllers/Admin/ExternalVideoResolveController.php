<?php

namespace App\Domains\Media\Http\Controllers\Admin;

use App\Domains\Identity\Models\User;
use App\Domains\Media\Actions\ResolveExternalVideo;
use App\Domains\Media\Http\Requests\Admin\ExternalVideoResolveRequest;
use Illuminate\Http\JsonResponse;

class ExternalVideoResolveController
{
    public function __invoke(
        ExternalVideoResolveRequest $request,
        ResolveExternalVideo $resolveExternalVideo,
    ): JsonResponse {
        $user = $request->user();

        if (! $user instanceof User) {
            abort(401);
        }

        $result = $resolveExternalVideo->handle(
            (string) $request->validated('url'),
            $user,
        );
        $video = $result['video'];

        return response()->json([
            'id' => (int) $video->getKey(),
            'provider' => $video->getRawOriginal('provider'),
            'provider_video_id' => $video->provider_video_id,
            'original_url' => $video->original_url,
            'embed_url' => $video->embed_url,
            'title' => $video->title,
            'caption' => $video->caption,
        ], $result['created'] ? 201 : 200);
    }
}
