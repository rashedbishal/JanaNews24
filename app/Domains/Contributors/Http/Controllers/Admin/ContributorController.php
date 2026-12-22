<?php

namespace App\Domains\Contributors\Http\Controllers\Admin;

use App\Domains\Contributors\Actions\DeleteContributor;
use App\Domains\Contributors\Actions\SaveContributor;
use App\Domains\Contributors\Enums\ContributorType;
use App\Domains\Contributors\Http\Requests\Admin\ContributorIndexRequest;
use App\Domains\Contributors\Http\Requests\Admin\ContributorSaveRequest;
use App\Domains\Contributors\Models\Contributor;
use App\Domains\Editorial\Enums\ArticleStatus;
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
            ->with('profileMedia:id,original_name')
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
                    'profile_image_name' => $contributor->profileMedia?->original_name,
                    'can_delete' => $publishedArticlesCount === 0,
                ];
            });

        return Inertia::render('admin/contributors/index', [
            'contributors' => $contributors,
            'filters' => [
                'type' => $filters['type'] ?? '',
                'active' => $filters['active'] ?? '',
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
            ->with('success', __('admin.flash.created', ['entity' => __('admin.entities.contributor')]));
    }

    public function edit(Contributor $contributor): Response
    {
        $contributor->load('profileMedia:id,original_name');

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
            ->with('success', __('admin.flash.updated', ['entity' => __('admin.entities.contributor')]));
    }

    public function destroy(Contributor $contributor, DeleteContributor $deleteContributor): RedirectResponse
    {
        $deleteContributor->handle($contributor);

        return to_route('admin.contributors.index')->with('success', __('admin.flash.deleted', [
            'entity' => __('admin.entities.contributor'),
        ]));
    }

    /**
     * @return array{profileImageName: string|null}
     */
    private function formData(?Contributor $contributor = null): array
    {
        $profileImageName = null;

        if ($contributor?->profile_media_id !== null) {
            $profileImageName = Media::query()
                ->whereKey($contributor->profile_media_id)
                ->where('media_type', MediaType::Image->value)
                ->value('original_name');
        }

        return [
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
