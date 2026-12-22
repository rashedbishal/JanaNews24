<?php

namespace App\Domains\Taxonomy\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Taxonomy\Models\Tag;
use Illuminate\Support\Facades\DB;

class SaveTag
{
    public function handle(?Tag $tag, string $name, string $slug): Tag
    {
        return DB::transaction(function () use ($tag, $name, $slug): Tag {
            $oldValues = $tag === null
                ? null
                : [
                    'id' => (int) $tag->getKey(),
                    'name' => $tag->name,
                    'slug' => $tag->slug,
                ];
            $tag = $tag === null
                ? new Tag
                : Tag::query()->whereKey($tag->getKey())->lockForUpdate()->firstOrFail();

            $tag->fill([
                'name' => $name,
                'slug' => $slug,
            ]);
            $tag->save();

            app(AuditLogger::class)->log(
                $oldValues === null ? 'tag.created' : 'tag.updated',
                $tag,
                $oldValues,
                [
                    'id' => (int) $tag->getKey(),
                    'name' => $tag->name,
                    'slug' => $tag->slug,
                ],
            );

            return $tag;
        });
    }
}
