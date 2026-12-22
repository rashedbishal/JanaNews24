<?php

namespace App\Domains\Media\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Editorial\Services\PublicArticleCache;
use App\Domains\Media\Enums\MediaType;
use App\Domains\Media\Models\ExternalVideo;
use App\Domains\Media\Models\Media;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class UpdateExternalVideo
{
    public function __construct(
        private readonly PublicArticleCache $publicArticleCache,
    ) {}

    /**
     * @param  array<string, mixed>  $values
     */
    public function handle(ExternalVideo $video, array $values): ExternalVideo
    {
        $values = $this->validatedValues($values);

        return DB::transaction(function () use ($video, $values): ExternalVideo {
            $video = ExternalVideo::query()->whereKey($video->getKey())->lockForUpdate()->firstOrFail();
            if ($values['thumbnail_media_id'] !== null) {
                $hasUsableThumbnail = Media::query()
                    ->whereKey($values['thumbnail_media_id'])
                    ->where('media_type', MediaType::Image->value)
                    ->lockForUpdate()
                    ->exists();

                if (! $hasUsableThumbnail) {
                    throw ValidationException::withMessages([
                        'thumbnail_media_id' => __('admin.errors.active_image_required'),
                    ]);
                }
            }
            $articleIds = $video->articles()
                ->pluck('articles.id')
                ->map(static fn (int|string $id): int => (int) $id)
                ->all();
            $oldValues = $this->snapshot($video);
            $video->fill([
                'title' => $values['title'],
                'description' => $values['description'] ?? null,
                'caption' => $values['caption'] ?? null,
                'credit' => $values['credit'] ?? null,
                'thumbnail_media_id' => $values['thumbnail_media_id'] ?? null,
            ]);
            $video->save();

            app(AuditLogger::class)->log(
                'external_video.updated',
                $video,
                $oldValues,
                $this->snapshot($video),
            );
            DB::afterCommit(function () use ($articleIds): void {
                foreach ($articleIds as $articleId) {
                    $this->publicArticleCache->forgetArticle($articleId);
                }
            });

            return $video->refresh();
        });
    }

    public function delete(ExternalVideo $video): void
    {
        DB::transaction(function () use ($video): void {
            $video = ExternalVideo::query()->whereKey($video->getKey())->lockForUpdate()->firstOrFail();
            $usedArticles = $video->articles()
                ->select(['articles.id', 'articles.title'])
                ->orderBy('articles.id')
                ->get();

            if ($usedArticles->isNotEmpty()) {
                $titles = $usedArticles
                    ->take(3)
                    ->pluck('title')
                    ->implode(', ');
                $message = __('media.external_video_in_use', [
                    'count' => $usedArticles->count(),
                    'titles' => $titles,
                ]);

                if ($usedArticles->count() > 3) {
                    $message .= ' '.__('media.external_video_in_use_more', [
                        'count' => $usedArticles->count() - 3,
                    ]);
                }

                throw ValidationException::withMessages([
                    'external_video' => $message,
                ]);
            }

            $oldValues = $this->snapshot($video);
            $video->delete();

            app(AuditLogger::class)->log('external_video.deleted', $video, $oldValues, null);
        });
    }

    /**
     * @return array<string, mixed>
     */
    private function snapshot(ExternalVideo $video): array
    {
        return [
            'provider' => $video->provider->value,
            'provider_video_id' => $video->provider_video_id,
            'title' => $video->title,
            'description' => $video->description,
            'caption' => $video->caption,
            'credit' => $video->credit,
            'thumbnail_media_id' => $video->thumbnail_media_id === null ? null : (int) $video->thumbnail_media_id,
        ];
    }

    /**
     * @param  array<string, mixed>  $values
     * @return array{title: string, description: string|null, caption: string|null, credit: string|null, thumbnail_media_id: int|string|null}
     */
    private function validatedValues(array $values): array
    {
        $title = $values['title'] ?? null;
        $description = $values['description'] ?? null;
        $caption = $values['caption'] ?? null;
        $credit = $values['credit'] ?? null;
        $thumbnailMediaId = $values['thumbnail_media_id'] ?? null;

        if (
            ! is_string($title)
            || ($description !== null && ! is_string($description))
            || ($caption !== null && ! is_string($caption))
            || ($credit !== null && ! is_string($credit))
            || ($thumbnailMediaId !== null && ! is_int($thumbnailMediaId) && ! is_string($thumbnailMediaId))
        ) {
            throw ValidationException::withMessages([
                'video' => __('admin.errors.video_invalid'),
            ]);
        }

        return [
            'title' => $title,
            'description' => $description,
            'caption' => $caption,
            'credit' => $credit,
            'thumbnail_media_id' => $thumbnailMediaId,
        ];
    }
}
