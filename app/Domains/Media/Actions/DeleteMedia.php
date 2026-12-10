<?php

namespace App\Domains\Media\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Editorial\Models\ArticleRevision;
use App\Domains\Media\Models\Media;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class DeleteMedia
{
    public function __construct(private readonly AuditLogger $auditLogger) {}

    public function handle(Media $media): void
    {
        DB::transaction(function () use ($media): void {
            $media = Media::query()
                ->whereKey($media->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            if ($this->isReferenced($media)) {
                throw ValidationException::withMessages([
                    'media' => 'ব্যবহৃত মিডিয়া মুছে ফেলা যাবে না।',
                ]);
            }

            $oldValues = [
                'file_name' => $media->file_name,
                'media_type' => $media->getRawOriginal('media_type'),
                'checksum' => $media->checksum,
            ];

            $media->delete();

            $this->auditLogger->log('media.deleted', $media, $oldValues, null);
        });
    }

    private function isReferenced(Media $media): bool
    {
        $id = $media->getKey();

        return DB::table('articles')->where('featured_media_id', $id)->exists()
            || DB::table('article_revisions')->where('featured_media_id', $id)->exists()
            || ArticleRevision::query()
                ->whereJsonContains('media_snapshot', ['media_id' => $id])
                ->exists()
            || DB::table('article_media')->where('media_id', $id)->exists()
            || DB::table('galleries')->where('cover_media_id', $id)->exists()
            || DB::table('gallery_items')->where('media_id', $id)->exists()
            || DB::table('external_videos')->where('thumbnail_media_id', $id)->exists()
            || DB::table('contributors')->where('profile_media_id', $id)->exists()
            || DB::table('categories')->where('image_media_id', $id)->exists()
            || DB::table('users')->where('avatar_media_id', $id)->exists()
            || DB::table('readers')->where('avatar_media_id', $id)->exists()
            || DB::table('advertisements')->where('media_id', $id)->exists()
            || DB::table('site_settings')
                ->where('setting_key', 'site.logo_media_id')
                ->whereJsonContains('setting_value', $id)
                ->exists();
    }
}
