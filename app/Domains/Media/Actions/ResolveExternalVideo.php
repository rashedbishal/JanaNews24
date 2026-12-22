<?php

namespace App\Domains\Media\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Editorial\Services\PublicArticleCache;
use App\Domains\Identity\Models\User;
use App\Domains\Media\Enums\VideoProvider;
use App\Domains\Media\Models\ExternalVideo;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class ResolveExternalVideo
{
    public function __construct(
        private readonly PublicArticleCache $publicArticleCache,
    ) {}

    /**
     * @return array{video: ExternalVideo, created: bool}
     */
    public function handle(string $url, User $creator): array
    {
        $reference = $this->parseUrl($url);

        return DB::transaction(function () use ($creator, $reference): array {
            $video = ExternalVideo::withTrashed()
                ->where('provider', $reference['provider']->value)
                ->where('provider_video_id', $reference['provider_video_id'])
                ->lockForUpdate()
                ->first();

            if ($video instanceof ExternalVideo) {
                if ($video->trashed()) {
                    $articleIds = $video->articles()
                        ->pluck('articles.id')
                        ->map(static fn (int|string $id): int => (int) $id)
                        ->all();
                    $video->restore();
                    app(AuditLogger::class)->log(
                        'external_video.restored',
                        $video,
                        ['deleted_at' => $video->getRawOriginal('deleted_at')],
                        ['deleted_at' => null],
                    );
                    DB::afterCommit(function () use ($articleIds): void {
                        foreach ($articleIds as $articleId) {
                            $this->publicArticleCache->forgetArticle($articleId);
                        }
                    });
                }

                return ['video' => $video, 'created' => false];
            }

            $video = ExternalVideo::query()->create([
                'provider' => $reference['provider']->value,
                'provider_video_id' => $reference['provider_video_id'],
                'original_url' => $reference['original_url'],
                'embed_url' => $reference['embed_url'],
                'title' => __('media.video_title', [
                    'provider' => $reference['provider']->label(),
                ]),
                'created_by' => $creator->getKey(),
            ]);
            app(AuditLogger::class)->log(
                'external_video.created',
                $video,
                null,
                [
                    'provider' => $video->provider->value,
                    'provider_video_id' => $video->provider_video_id,
                    'title' => $video->title,
                ],
            );

            return ['video' => $video, 'created' => true];
        });
    }

    /**
     * @return array{
     *   provider: VideoProvider,
     *   provider_video_id: string,
     *   original_url: string,
     *   embed_url: string
     * }
     */
    private function parseUrl(string $input): array
    {
        $url = trim($input);
        $parts = parse_url($url);
        $host = strtolower((string) ($parts['host'] ?? ''));
        $scheme = strtolower((string) ($parts['scheme'] ?? ''));

        if (
            ! in_array($scheme, ['http', 'https'], true)
            || isset($parts['user'])
            || isset($parts['pass'])
        ) {
            $this->invalidUrl();
        }

        $query = [];
        parse_str((string) ($parts['query'] ?? ''), $query);
        $path = trim((string) ($parts['path'] ?? ''), '/');
        $segments = $path === '' ? [] : explode('/', $path);

        if ($host === 'youtu.be') {
            $provider = VideoProvider::YouTube;
            $providerVideoId = $segments[0] ?? '';
        } elseif (in_array($host, ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com'], true)) {
            $provider = VideoProvider::YouTube;

            if (($segments[0] ?? null) === 'watch') {
                $providerVideoId = is_string($query['v'] ?? null) ? $query['v'] : '';
            } elseif (in_array($segments[0] ?? null, ['embed', 'shorts', 'live'], true)) {
                $providerVideoId = $segments[1] ?? '';
            } else {
                $providerVideoId = '';
            }
        } elseif (in_array($host, ['facebook.com', 'www.facebook.com', 'm.facebook.com'], true)) {
            $provider = VideoProvider::Facebook;
            $providerVideoId = $this->facebookVideoId($segments, $query);
        } elseif ($host === 'fb.watch') {
            $provider = VideoProvider::Facebook;
            $providerVideoId = $segments[0] ?? '';
        } else {
            $this->invalidUrl();
        }

        if ($providerVideoId === '' || preg_match('/\A[A-Za-z0-9_-]{3,100}\z/', $providerVideoId) !== 1) {
            $this->invalidUrl();
        }

        $originalUrl = match ($provider) {
            VideoProvider::YouTube => 'https://www.youtube.com/watch?v='.$providerVideoId,
            VideoProvider::Facebook => 'https://www.facebook.com/watch/?v='.$providerVideoId,
        };
        $embedUrl = match ($provider) {
            VideoProvider::YouTube => 'https://www.youtube-nocookie.com/embed/'.$providerVideoId,
            VideoProvider::Facebook => 'https://www.facebook.com/plugins/video.php?href='
                .rawurlencode($originalUrl)
                .'&show_text=false',
        };

        return [
            'provider' => $provider,
            'provider_video_id' => $providerVideoId,
            'original_url' => $originalUrl,
            'embed_url' => $embedUrl,
        ];
    }

    /**
     * @param  list<string>  $segments
     * @param  array<array-key, mixed>  $query
     */
    private function facebookVideoId(array $segments, array $query): string
    {
        if (is_string($query['v'] ?? null)) {
            return $query['v'];
        }

        foreach (['videos', 'reel', 'watch'] as $segmentName) {
            $index = array_search($segmentName, $segments, true);

            if ($index !== false && is_string($segments[$index + 1] ?? null)) {
                return $segments[$index + 1];
            }
        }

        return '';
    }

    private function invalidUrl(): never
    {
        throw ValidationException::withMessages([
            'url' => __('admin.errors.video_url_invalid'),
        ]);
    }
}
