<?php

namespace App\Domains\Media\Http\Controllers\Admin;

use App\Domains\Identity\Models\User;
use App\Domains\Media\Actions\ResolveExternalVideo;
use App\Domains\Media\Actions\UpdateExternalVideo;
use App\Domains\Media\Enums\VideoProvider;
use App\Domains\Media\Http\Requests\Admin\ExternalVideoResolveRequest;
use App\Domains\Media\Http\Requests\Admin\ExternalVideoUpdateRequest;
use App\Domains\Media\Models\ExternalVideo;
use App\Domains\Media\Models\Media;
use Illuminate\Http\RedirectResponse;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class ExternalVideoController
{
    public function store(
        ExternalVideoResolveRequest $request,
        ResolveExternalVideo $resolveExternalVideo,
    ): RedirectResponse {
        $user = $request->user();

        if (! $user instanceof User) {
            abort(401);
        }

        $url = $request->validated('url');

        if (! is_string($url)) {
            throw ValidationException::withMessages([
                'url' => 'ভিডিও লিংকটি সঠিক নয়।',
            ]);
        }

        $resolveExternalVideo->handle($url, $user);

        return back()->with('success', 'ভিডিওটি লাইব্রেরিতে যোগ হয়েছে।');
    }

    public function index(): Response
    {
        $videos = ExternalVideo::query()
            ->with('thumbnail:id,storage_path,disk,variants,alt_text')
            ->withCount('articles')
            ->orderByDesc('updated_at')
            ->paginate(20)
            ->through(static fn (ExternalVideo $video): array => [
                'id' => (int) $video->getKey(),
                'provider' => $video->provider->value,
                'provider_label' => $video->provider->label(),
                'provider_video_id' => $video->provider_video_id,
                'original_url' => $video->original_url,
                'title' => $video->title,
                'description' => $video->description,
                'caption' => $video->caption,
                'credit' => $video->credit,
                'thumbnail_media_id' => $video->thumbnail_media_id === null
                    ? null
                    : (int) $video->thumbnail_media_id,
                'thumbnail_url' => $video->thumbnail instanceof Media
                    ? $video->thumbnail->url
                    : null,
                'articles_count' => $video->articles_count,
            ]);

        return Inertia::render('admin/external-videos/index', [
            'videos' => $videos,
            'providers' => array_map(
                static fn (VideoProvider $provider): array => [
                    'value' => $provider->value,
                    'label' => $provider->label(),
                ],
                VideoProvider::cases(),
            ),
        ]);
    }

    public function update(
        ExternalVideoUpdateRequest $request,
        ExternalVideo $externalVideo,
        UpdateExternalVideo $updateExternalVideo,
    ): RedirectResponse {
        if (! $request->user() instanceof User) {
            abort(401);
        }

        $updateExternalVideo->handle($externalVideo, $request->validated());

        return back()->with('success', 'ভিডিওর তথ্য হালনাগাদ হয়েছে।');
    }

    public function destroy(
        ExternalVideo $externalVideo,
        UpdateExternalVideo $updateExternalVideo,
    ): RedirectResponse {
        $updateExternalVideo->delete($externalVideo);

        return back()->with('success', 'বহিঃস্থ ভিডিওটি সরানো হয়েছে।');
    }
}
