<?php

namespace App\Domains\Contributors\Http\Controllers\Admin;

use App\Domains\Contributors\Enums\ContributorType;
use App\Domains\Contributors\Models\Contributor;
use App\Domains\Identity\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ContributorSearchController
{
    public function __invoke(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'q' => ['nullable', 'string', 'max:100'],
        ]);
        $search = trim((string) ($validated['q'] ?? ''));
        $matching = Contributor::query()
            ->where('is_active', true)
            ->when($search !== '', static function (Builder $query) use ($search): void {
                $query->where(static function (Builder $query) use ($search): void {
                    $query->where('name', 'like', "%{$search}%")
                        ->orWhere('name_en', 'like', "%{$search}%")
                        ->orWhere('slug', 'like', "%{$search}%");
                });
            });
        $user = $request->user();
        $ownContributor = $user instanceof User
            ? (clone $matching)->where('user_id', $user->getKey())->first()
            : null;
        $remaining = clone $matching;

        if ($ownContributor !== null) {
            $remaining->where('id', '!=', $ownContributor->getKey());
        }

        $otherContributors = $remaining
            ->orderBy('name')
            ->limit($ownContributor === null ? 20 : 19)
            ->get();
        $contributors = $ownContributor === null
            ? $otherContributors
            : $otherContributors->prepend($ownContributor);

        return response()->json($contributors->map(static function (Contributor $contributor) use (
            $ownContributor,
        ): array {
            $type = ContributorType::from((string) $contributor->getRawOriginal('contributor_type'));

            return [
                'id' => (int) $contributor->getKey(),
                'name' => $contributor->name,
                'slug' => $contributor->slug,
                'designation' => $contributor->designation,
                'contributor_type' => $type->value,
                'contributor_type_label' => $type->label(),
                'is_self' => $ownContributor?->is($contributor) ?? false,
            ];
        })->values());
    }
}
