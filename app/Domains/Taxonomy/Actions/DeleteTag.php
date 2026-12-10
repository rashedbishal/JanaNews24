<?php

namespace App\Domains\Taxonomy\Actions;

use App\Domains\Taxonomy\Models\Tag;
use Illuminate\Support\Facades\DB;

class DeleteTag
{
    public function handle(Tag $tag): void
    {
        DB::transaction(function () use ($tag): void {
            Tag::query()->whereKey($tag->getKey())->lockForUpdate()->firstOrFail()->delete();
        });
    }
}
