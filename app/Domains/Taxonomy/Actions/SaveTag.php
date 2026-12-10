<?php

namespace App\Domains\Taxonomy\Actions;

use App\Domains\Taxonomy\Models\Tag;
use Illuminate\Support\Facades\DB;

class SaveTag
{
    public function handle(?Tag $tag, string $name, string $slug): Tag
    {
        return DB::transaction(function () use ($tag, $name, $slug): Tag {
            $tag = $tag === null
                ? new Tag
                : Tag::query()->whereKey($tag->getKey())->lockForUpdate()->firstOrFail();

            $tag->fill([
                'name' => $name,
                'slug' => $slug,
            ]);
            $tag->save();

            return $tag;
        });
    }
}
