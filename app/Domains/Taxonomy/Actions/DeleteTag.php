<?php

namespace App\Domains\Taxonomy\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Taxonomy\Models\Tag;
use Illuminate\Support\Facades\DB;

class DeleteTag
{
    public function handle(Tag $tag): void
    {
        DB::transaction(function () use ($tag): void {
            $tag = Tag::query()->whereKey($tag->getKey())->lockForUpdate()->firstOrFail();
            $articleCount = DB::table('article_tags as article_tags')
                ->join('articles', 'articles.id', '=', 'article_tags.article_id')
                ->whereNull('articles.deleted_at')
                ->where('article_tags.tag_id', $tag->getKey())
                ->count();
            $oldValues = [
                'id' => (int) $tag->getKey(),
                'name' => $tag->name,
                'slug' => $tag->slug,
                'article_count' => $articleCount,
            ];

            $tag->delete();

            app(AuditLogger::class)->log(
                'tag.deleted',
                $tag,
                $oldValues,
                null,
            );
        });
    }
}
