<?php

namespace App\Domains\Contributors\Http\Controllers\Admin;

use App\Domains\Contributors\Actions\DeleteContributor;
use App\Domains\Contributors\Actions\SaveContributor;
use App\Domains\Contributors\Enums\ContributorType;
use App\Domains\Contributors\Http\Requests\Admin\ContributorIndexRequest;
use App\Domains\Contributors\Http\Requests\Admin\ContributorSaveRequest;
use App\Domains\Contributors\Models\Contributor;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Identity\Models\User;
use App\Domains\Media\Enums\MediaType;
use App\Domains\Media\Models\Media;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Inertia\Inertia;
use Inertia\Response;

class ContributorController
{
    public function index(ContributorIndexRequest $request): Response
    {
        $filters = $request->validated();
        $contributors = Contributor::query()
            ->with(['user:id,name', 'profileMedia:id,original_name'])
            ->withCount([
                'articles as published_articles_count' => static fn (Builder $query) => $query
                    ->where('articles.status', ArticleStatus::Published->value),
            ])
            ->when(
                filled($filters['type'] ?? null),
                static fn (Builder $query) => $query->where('contributor_type', $filters['type']),
            )
            ->when(
                filled($filters['active'] ?? null),
                static fn (Builder $query) => $query->where('is_active', $filters['active'] === 'active'),
            )
            ->when(
                ($filters['linked'] ?? null) === 'linked',
                static fn (Builder $query) => $query->whereNotNull('user_id'),
            )
            ->when(
                ($filters['linked'] ?? null) === 'unlinked',
                static fn (Builder $query) => $query->whereNull('user_id'),
            )
            ->orderBy('name')
            ->paginate(20)
            ->withQueryString()
            ->through(static function (Contributor $contributor): array {
                $type = ContributorType::from((string) $contributor->getRawOriginal('contributor_type'));
                $publishedArticlesCount = (int) $contributor->getAttribute('published_articles_count');

                return [
                    'id' => (int) $contributor->getKey(),
                    'name' => $contributor->name,
                    'name_en' => $contributor->name_en,
                    'slug' => $contributor->slug,
                    'designation' => $contributor->designation,
                    'contributor_type' => $type->value,
                    'type_label' => $type->label(),
                    'is_active' => $contributor->is_active,
                    'user_name' => $contributor->user?->name,
                    'profile_image_name' => $contributor->profileMedia?->original_name,
                    'can_delete' => $publishedArticlesCount === 0,
                ];
            });

        return Inertia::render('admin/contributors/index', [
            'contributors' => $contributors,
            'filters' => [
                'type' => $filters['type'] ?? '',
                'active' => $filters['active'] ?? '',
                'linked' => $filters['linked'] ?? '',
            ],
            'contributorTypes' => $this->contributorTypes(),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('admin/contributors/create', [
            ...$this->formData(),
            'contributorTypes' => $this->contributorTypes(),
        ]);
    }

    public function store(ContributorSaveRequest $request, SaveContributor $saveContributor): RedirectResponse
    {
        $contributor = $saveContributor->handle(null, $request->validated());

        return to_route('admin.contributors.edit', $contributor)
            ->with('success', 'অবদানকারী তৈরি হয়েছে।');
    }

    public function edit(Contributor $contributor): Response
    {
        $contributor->load(['user:id,name', 'profileMedia:id,original_name']);

        return Inertia::render('admin/contributors/edit', [
            ...$this->formData($contributor),
            'contributor' => [
                'id' => (int) $contributor->getKey(),
                'name' => $contributor->name,
                'name_en' => $contributor->name_en,
                'slug' => $contributor->slug,
                'designation' => $contributor->designation,
                'bio' => $contributor->bio,
                'profile_media_id' => $contributor->profile_media_id === null
                    ? null
                    : (int) $contributor->profile_media_id,
                'profile_image_name' => $contributor->profileMedia?->original_name,
                'contributor_type' => ContributorType::from(
                    (string) $contributor->getRawOriginal('contributor_type'),
                )->value,
                'user_id' => $contributor->user_id === null ? null : (int) $contributor->user_id,
                'is_active' => $contributor->is_active,
            ],
            'contributorTypes' => $this->contributorTypes(),
        ]);
    }

    public function update(
        ContributorSaveRequest $request,
        Contributor $contributor,
        SaveContributor $saveContributor,
    ): RedirectResponse {
        $saveContributor->handle($contributor, $request->validated());

        return to_route('admin.contributors.edit', $contributor)
            ->with('success', 'অবদানকারী হালনাগাদ হয়েছে।');
    }

    public function destroy(Contributor $contributor, DeleteContributor $deleteContributor): RedirectResponse
    {
        $deleteContributor->handle($contributor);

        return to_route('admin.contributors.index')->with('success', 'অবদানকারী মুছে ফেলা হয়েছে।');
    }

    /**
     * @return array{
     *   userOptions: list<array{id: int, label: string}>,
     *   profileImageName: string|null
     * }
     */
    private function formData(?Contributor $contributor = null): array
    {
        $linkedUserIds = Contributor::withTrashed()
            ->whereNotNull('user_id')
            ->when(
                $contributor !== null,
                static fn (Builder $query) => $query->where('id', '!=', $contributor->getKey()),
            )
            ->pluck('user_id')
            ->all();

        $userOptions = User::query()
            ->whereNotIn('id', $linkedUserIds)
            ->orderBy('name')
            ->get(['id', 'name', 'designation'])
            ->map(static fn (User $user): array => [
                'id' => (int) $user->getKey(),
                'label' => $user->designation
                    ? "{$user->name} · {$user->designation}"
                    : $user->name,
            ])
            ->all();

        $profileImageName = null;

        if ($contributor?->profile_media_id !== null) {
            $profileImageName = Media::query()
                ->whereKey($contributor->profile_media_id)
                ->where('media_type', MediaType::Image->value)
                ->value('original_name');
        }

        return [
            'userOptions' => array_values($userOptions),
            'profileImageName' => is_string($profileImageName) ? $profileImageName : null,
        ];
    }

    /**
     * @return list<array{value: string, label: string}>
     */
    private function contributorTypes(): array
    {
        return array_map(
            static fn (ContributorType $type): array => [
                'value' => $type->value,
                'label' => $type->label(),
            ],
            ContributorType::cases(),
        );
    }
}
