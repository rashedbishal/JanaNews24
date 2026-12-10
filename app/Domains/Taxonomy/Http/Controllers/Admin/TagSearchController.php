<?php

namespace App\Domains\Taxonomy\Http\Controllers\Admin;

use App\Domains\Taxonomy\Models\Tag;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TagSearchController
{
    public function __invoke(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'q' => ['nullable', 'string', 'max:100'],
        ]);
        $search = trim((string) ($validated['q'] ?? ''));
        $tags = Tag::query()
            ->select(['id', 'name'])
            ->when($search !== '', static function (Builder $query) use ($search): void {
                $query->where(static function (Builder $query) use ($search): void {
                    $query->where('name', 'like', "%{$search}%")
                        ->orWhere('slug', 'like', "%{$search}%");
                });
            })
            ->orderBy('name')
            ->limit(20)
            ->get()
            ->map(static fn (Tag $tag): array => [
                'id' => (int) $tag->getKey(),
                'name' => $tag->name,
            ]);

        return response()->json($tags);
    }
}
