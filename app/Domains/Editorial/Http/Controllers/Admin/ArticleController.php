<?php

namespace App\Domains\Editorial\Http\Controllers\Admin;

use App\Domains\Contributors\Models\Contributor;
use App\Domains\Editorial\Actions\CreateArticle;
use App\Domains\Editorial\Actions\SaveWorkingDraft;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Enums\RevisionStatus;
use App\Domains\Editorial\Http\Requests\Admin\SaveArticleDraftRequest;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Models\ArticleRevision;
use App\Domains\Editorial\Models\Correction;
use App\Domains\Geography\Models\District;
use App\Domains\Geography\Models\Division;
use App\Domains\Geography\Models\Upazila;
use App\Domains\Identity\Models\User;
use App\Domains\Media\Models\ExternalVideo;
use App\Domains\Media\Models\Media;
use App\Domains\Taxonomy\Enums\CategoryKind;
use App\Domains\Taxonomy\Models\Category;
use App\Domains\Taxonomy\Models\Tag;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ArticleController
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        abort_unless($user instanceof User && $user->hasAnyPermission([
            'articles.create',
            'articles.edit_own',
            'articles.edit_any',
        ]), 403);

        $filters = $request->validate([
            'scope' => ['nullable', Rule::in(['mine_drafts', 'mine', 'all'])],
            'status' => ['nullable', Rule::enum(ArticleStatus::class)],
            'category_id' => ['nullable', 'integer', Rule::exists('categories', 'id')],
            'author_id' => ['nullable', 'integer', Rule::exists('users', 'id')],
            'date_from' => ['nullable', 'date'],
            'date_to' => ['nullable', 'date', 'after_or_equal:date_from'],
            'search' => ['nullable', 'string', 'max:500'],
        ]);
        $scope = $filters['scope'] ?? 'mine_drafts';
        $canSeeAll = $user->hasPermission('articles.edit_any') && $scope === 'all';
        $query = Article::query()
            ->with(['author:id,name', 'category:id,name', 'currentVersion:id,article_id,version_number'])
            ->when(! $canSeeAll, fn (Builder $builder): Builder => $builder->where('author_id', $user->getKey()))
            ->when(
                ! $canSeeAll && $scope === 'mine_drafts',
                fn (Builder $builder): Builder => $builder->where('status', ArticleStatus::Draft->value),
            )
            ->when(isset($filters['status']), fn (Builder $builder): Builder => $builder->where('status', $filters['status']))
            ->when(isset($filters['category_id']), fn (Builder $builder): Builder => $builder->where('category_id', $filters['category_id']))
            ->when(isset($filters['author_id']), fn (Builder $builder): Builder => $builder->where('author_id', $filters['author_id']))
            ->when(isset($filters['date_from']), fn (Builder $builder): Builder => $builder->whereDate('created_at', '>=', $filters['date_from']))
            ->when(isset($filters['date_to']), fn (Builder $builder): Builder => $builder->whereDate('created_at', '<=', $filters['date_to']))
            ->when(isset($filters['search']) && $filters['search'] !== '', fn (Builder $builder): Builder => $builder->where('title', 'like', '%'.$filters['search'].'%'))
            ->latest('updated_at');

        $articles = $query->paginate(20)->withQueryString();
        $articles->through(static fn (Article $article): array => [
            'id' => (int) $article->getKey(),
            'title' => $article->title,
            'slug' => $article->slug,
            'status' => $article->status->value,
            'author_name' => $article->author?->name,
            'category_name' => $article->category?->name,
            'version_number' => $article->currentVersion?->version_number,
            'updated_at' => $article->updated_at?->toIso8601String(),
            'edit_url' => route('admin.articles.edit', $article),
            'show_url' => route('admin.articles.show', $article),
        ]);

        return Inertia::render('admin/articles/index', [
            'articles' => $articles,
            'filters' => [
                'scope' => $scope,
                'status' => $filters['status'] ?? '',
                'category_id' => $filters['category_id'] ?? '',
                'author_id' => $filters['author_id'] ?? '',
                'date_from' => $filters['date_from'] ?? '',
                'date_to' => $filters['date_to'] ?? '',
                'search' => $filters['search'] ?? '',
            ],
            'canSeeAll' => $user->hasPermission('articles.edit_any'),
            'statusOptions' => array_map(
                static fn (ArticleStatus $status): array => [
                    'value' => $status->value,
                    'label' => $status->label(),
                ],
                ArticleStatus::cases(),
            ),
            'categoryOptions' => Category::query()
                ->where('kind', CategoryKind::Editorial->value)
                ->orderBy('name')
                ->get(['id', 'name'])
                ->map(static fn (Category $category): array => [
                    'id' => (int) $category->getKey(),
                    'name' => $category->name,
                ])
                ->all(),
            'authorOptions' => User::query()
                ->whereHas('articles')
                ->orderBy('name')
                ->get(['id', 'name'])
                ->map(static fn (User $author): array => [
                    'id' => (int) $author->getKey(),
                    'name' => $author->name,
                ])
                ->all(),
        ]);
    }

    public function create(Request $request): Response
    {
        Gate::authorize('create', Article::class);
        $user = $request->user();
        $contributor = $user instanceof User
            ? $user->contributor()->where('is_active', true)->first()
            : null;

        return Inertia::render('admin/articles/create', [
            ...$this->formOptions(),
            'defaults' => [
                'title' => '',
                'slug' => '',
                'subtitle' => '',
                'summary' => '',
                'body' => ['type' => 'doc', 'content' => [['type' => 'paragraph']]],
                'primary_category_id' => '',
                'secondary_category_ids' => [],
                'tag_ids' => [],
                'authors' => $contributor === null ? [] : [[
                    'contributor_id' => (int) $contributor->getKey(),
                    'contribution' => null,
                ]],
                'featured_media_id' => null,
                'featured_image_caption' => '',
                'featured_image_credit' => '',
                'attached_media' => [],
                'locations' => [],
                'meta_title' => '',
                'meta_description' => '',
                'canonical_url' => '',
                'is_sponsored' => false,
                'sponsor_name' => '',
                'allow_comments' => true,
                'priority' => 0,
            ],
            'featuredMedia' => null,
            'status' => ArticleStatus::Draft->value,
            'isEditing' => false,
        ]);
    }

    public function store(SaveArticleDraftRequest $request, CreateArticle $createArticle): RedirectResponse
    {
        $user = $request->user();
        abort_unless($user instanceof User, 403);
        $article = $createArticle->handle($user, $request->validated());

        return to_route('admin.articles.edit', $article)
            ->with('success', 'সংবাদের খসড়া তৈরি হয়েছে।');
    }

    public function edit(Article $article): Response
    {
        Gate::authorize('update', $article);
        $revision = $article->currentVersion;

        abort_unless(
            $revision instanceof ArticleRevision && $revision->status === RevisionStatus::Draft,
            404,
        );

        return Inertia::render('admin/articles/edit', [
            ...$this->formOptions($revision, $article),
            'defaults' => $this->draftDefaults($revision, $article),
            'featuredMedia' => $revision->featuredMedia === null ? null : [
                'id' => (int) $revision->featuredMedia->getKey(),
                'url' => $revision->featuredMedia->url,
                'variants' => $revision->featuredMedia->variants ?? [],
                'alt' => $revision->featuredMedia->alt_text,
                'caption' => $revision->featuredMedia->caption,
                'credit' => $revision->featuredMedia->credit,
                'width' => $revision->featuredMedia->width,
                'height' => $revision->featuredMedia->height,
                'media_type' => $revision->featuredMedia->media_type->value,
                'original_name' => $revision->featuredMedia->original_name,
            ],
            'articleId' => (int) $article->getKey(),
            'status' => $article->status->value,
            'autosaveUrl' => route('admin.articles.autosave', $article),
            'isPublishedEdit' => $article->published_version_id !== null,
            'classificationPreviewUrl' => route('admin.articles.classification-preview', $article),
            'classificationUrl' => route('admin.articles.classify', $article),
            'workflow' => $this->workflowData($article, request()->user()),
            'isEditing' => true,
        ]);
    }

    public function update(
        SaveArticleDraftRequest $request,
        Article $article,
        SaveWorkingDraft $saveWorkingDraft,
    ): RedirectResponse {
        $user = $request->user();
        abort_unless($user instanceof User, 403);
        $saveWorkingDraft->handle($article, $user, $request->validated());

        return to_route('admin.articles.edit', $article)
            ->with('success', 'খসড়া সংরক্ষণ হয়েছে।');
    }

    public function show(Article $article): Response
    {
        Gate::authorize('view', $article);
        $revision = $article->pendingRevision ?? $article->currentVersion;

        abort_unless($revision instanceof ArticleRevision, 404);
        $user = request()->user();
        abort_unless($user instanceof User, 403);

        return Inertia::render('admin/articles/show', [
            'article' => [
                'id' => (int) $article->getKey(),
                'status' => $article->status->value,
                'author_name' => $article->author?->name,
                'updated_at' => $article->updated_at?->toIso8601String(),
            ],
            'revision' => [
                'version_number' => $revision->version_number,
                'title' => $revision->title,
                'slug' => $revision->slug,
                'subtitle' => $revision->subtitle,
                'summary' => $revision->summary,
                'body' => $revision->body,
                'body_plain_text' => $revision->body_plain_text,
                'category_name' => $revision->category?->name,
                'categories_snapshot' => $revision->categories_snapshot ?? [],
                'tags_snapshot' => $revision->tags_snapshot ?? [],
                'authors_snapshot' => $revision->authors_snapshot ?? [],
                'locations_snapshot' => $revision->locations_snapshot ?? [],
                'meta_title' => $revision->meta_title,
                'meta_description' => $revision->meta_description,
                'canonical_url' => $revision->canonical_url,
                'is_sponsored' => $revision->is_sponsored,
                'sponsor_name' => $revision->sponsor_name,
            ],
            'canEdit' => Gate::allows('update', $article),
            'canStartPublishedEdit' => Gate::allows('startPublishedEdit', $article)
                && $article->pending_revision_id === null
                && ! Gate::allows('update', $article),
            'canCorrect' => Gate::allows('correct', $article),
            'corrections' => $article->corrections()
                ->with('correctedBy:id,name')
                ->latest('created_at')
                ->get()
                ->map(static fn (Correction $correction): array => [
                    'id' => (int) $correction->getKey(),
                    'correction_note' => $correction->correction_note,
                    'previous_text' => $correction->previous_text,
                    'corrected_text' => $correction->corrected_text,
                    'is_public' => $correction->is_public,
                    'corrected_by' => $correction->correctedBy?->name,
                    'created_at' => $correction->created_at?->toIso8601String(),
                ]),
            'workflow' => $this->workflowData($article, $user),
            'publication' => $this->publicationData($article, $user),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function publicationData(Article $article, User $user): array
    {
        $pendingRevision = $article->pendingRevision;
        $pendingIsApproved = $pendingRevision instanceof ArticleRevision
            && $pendingRevision->status === RevisionStatus::Approved;

        return [
            'scheduled_at' => $article->scheduled_at?->toIso8601String(),
            'can' => [
                'publish' => $pendingIsApproved
                    && in_array($article->status, [
                        ArticleStatus::Approved,
                        ArticleStatus::Scheduled,
                        ArticleStatus::Published,
                    ], true)
                    && $user->hasPermission('articles.publish'),
                'schedule' => $pendingIsApproved
                    && in_array($article->status, [
                        ArticleStatus::Approved,
                        ArticleStatus::Scheduled,
                        ArticleStatus::Published,
                    ], true)
                    && $user->hasPermission('articles.publish'),
                'unschedule' => $article->scheduled_at !== null
                    && in_array($article->status, [ArticleStatus::Scheduled, ArticleStatus::Published], true)
                    && $user->hasPermission('articles.publish'),
                'archive' => in_array($article->status, [
                    ArticleStatus::Published,
                    ArticleStatus::Draft,
                    ArticleStatus::Rejected,
                ], true) && $user->hasPermission('articles.archive'),
                'restore' => $article->status === ArticleStatus::Archived
                    && $article->published_version_id !== null
                    && $user->hasPermission('articles.archive')
                    && $user->hasPermission('articles.publish'),
                'invalidateApproval' => $article->published_version_id === null
                    && in_array($article->status, [ArticleStatus::Approved, ArticleStatus::Scheduled], true)
                    && $user->hasPermission('articles.edit_any'),
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function workflowData(Article $article, mixed $user): array
    {
        $assignedEditor = $article->assignedEditor;
        $lastRemarks = $article->workflows()
            ->whereNotNull('remarks')
            ->latest('id')
            ->value('remarks');
        $can = [];
        $editors = [];

        if ($user instanceof User) {
            foreach ([
                'submit' => 'submit',
                'withdraw' => 'withdraw',
                'claim' => 'claim',
                'release' => 'release',
                'reassign' => 'reassign',
                'request_revision' => 'requestRevision',
                'approve' => 'approve',
                'reject' => 'reject',
                'reopen' => 'reopen',
            ] as $key => $ability) {
                $can[$key] = Gate::forUser($user)->allows($ability, $article);
            }

            if ($user->hasPermission('articles.reassign')) {
                $editors = User::query()
                    ->where('is_active', true)
                    ->whereHas(
                        'roles.permissions',
                        static fn (Builder $builder): Builder => $builder->where('permissions.name', 'articles.claim'),
                    )
                    ->orderBy('name')
                    ->get(['id', 'name'])
                    ->map(static fn (User $editor): array => [
                        'id' => (int) $editor->getKey(),
                        'name' => $editor->name,
                    ])
                    ->all();
            }
        }

        return [
            'status' => $article->status->value,
            'assigned_editor' => $assignedEditor === null ? null : [
                'id' => (int) $assignedEditor->getKey(),
                'name' => $assignedEditor->name,
            ],
            'claimed_at' => $article->claimed_at?->toIso8601String(),
            'review_deadline_at' => $article->review_deadline_at?->toIso8601String(),
            'last_remarks' => $lastRemarks,
            'can' => $can,
            'editors' => $editors,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function formOptions(?ArticleRevision $revision = null, ?Article $article = null): array
    {
        $categories = Category::query()
            ->where('kind', CategoryKind::Editorial->value)
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name', 'slug']);
        $tags = Tag::query()->orderBy('name')->get(['id', 'name']);
        $contributors = Contributor::query()
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name', 'designation']);
        $revisionMediaSnapshot = $revision === null ? [] : ($revision->media_snapshot ?? []);
        $mediaIds = collect($revisionMediaSnapshot)
            ->pluck('media_id')
            ->filter()
            ->map(static fn (mixed $id): int => (int) $id)
            ->all();
        $mediaById = Media::query()->whereIn('id', $mediaIds)->get()->keyBy('id');
        $externalVideoIds = collect($revisionMediaSnapshot)
            ->pluck('external_video_id')
            ->filter()
            ->map(static fn (mixed $id): int => (int) $id)
            ->all();
        $videosById = ExternalVideo::query()->whereIn('id', $externalVideoIds)->get()->keyBy('id');
        $attachedMedia = [];

        foreach ($revisionMediaSnapshot as $attachment) {
            $mediaId = isset($attachment['media_id']) ? (int) $attachment['media_id'] : null;
            $videoId = isset($attachment['external_video_id']) ? (int) $attachment['external_video_id'] : null;
            $source = $mediaId !== null ? $mediaById->get($mediaId) : $videosById->get($videoId);
            $attachedMedia[] = [
                'media_id' => $mediaId,
                'external_video_id' => $videoId,
                'order' => (int) ($attachment['order'] ?? count($attachedMedia)),
                'caption_override' => $attachment['caption_override'] ?? null,
                'label' => $source instanceof Media
                    ? $source->original_name
                    : ($source instanceof ExternalVideo ? $source->title : 'মিডিয়া ফাইল'),
            ];
        }

        return [
            'categories' => $categories->map(static fn (Category $category): array => [
                'id' => (int) $category->getKey(),
                'name' => $category->name,
                'slug' => $category->slug,
            ])->all(),
            'tags' => $tags->map(static fn (Tag $tag): array => [
                'id' => (int) $tag->getKey(),
                'name' => $tag->name,
            ])->all(),
            'contributors' => $contributors->map(static fn (Contributor $contributor): array => [
                'id' => (int) $contributor->getKey(),
                'name' => $contributor->name,
                'designation' => $contributor->designation,
            ])->all(),
            'divisions' => Division::query()->orderBy('name')->get(['id', 'name'])->map(
                static fn (Division $division): array => [
                    'id' => (int) $division->getKey(),
                    'name' => $division->name,
                ],
            )->all(),
            'districts' => District::query()->orderBy('name')->get(['id', 'division_id', 'name'])->map(
                static fn (District $district): array => [
                    'id' => (int) $district->getKey(),
                    'division_id' => (int) $district->division_id,
                    'name' => $district->name,
                ],
            )->all(),
            'upazilas' => Upazila::query()->orderBy('name')->get(['id', 'district_id', 'name'])->map(
                static fn (Upazila $upazila): array => [
                    'id' => (int) $upazila->getKey(),
                    'district_id' => (int) $upazila->district_id,
                    'name' => $upazila->name,
                ],
            )->all(),
            'attachedMedia' => $attachedMedia,
            'status' => $article?->status->value ?? ArticleStatus::Draft->value,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function draftDefaults(ArticleRevision $revision, Article $article): array
    {
        $categories = $revision->categories_snapshot ?? [];
        $tags = $revision->tags_snapshot ?? [];

        return [
            'title' => $revision->title,
            'slug' => $revision->slug ?? '',
            'subtitle' => $revision->subtitle ?? '',
            'summary' => $revision->summary ?? '',
            'body' => $revision->body ?? ['type' => 'doc', 'content' => [['type' => 'paragraph']]],
            'primary_category_id' => (string) $revision->category_id,
            'secondary_category_ids' => array_values(array_map(
                static fn (array $category): string => (string) $category['id'],
                array_filter($categories, static fn (array $category): bool => ! ($category['is_primary'] ?? false)),
            )),
            'tag_ids' => array_values(array_map(
                static fn (array $tag): string => (string) $tag['id'],
                $tags,
            )),
            'authors' => $revision->authors_snapshot ?? [],
            'featured_media_id' => $revision->featured_media_id,
            'featured_image_caption' => $revision->featured_image_caption ?? '',
            'featured_image_credit' => $revision->featured_image_credit ?? '',
            'attached_media' => array_map(
                static fn (array $attachment): array => [
                    'media_id' => $attachment['media_id'] ?? null,
                    'external_video_id' => $attachment['external_video_id'] ?? null,
                    'order' => (int) ($attachment['order'] ?? 0),
                    'caption_override' => $attachment['caption_override'] ?? null,
                ],
                $revision->media_snapshot ?? [],
            ),
            'locations' => array_map(
                static fn (array $location): array => [
                    'division_id' => (string) $location['division_id'],
                    'district_id' => isset($location['district_id']) ? (string) $location['district_id'] : '',
                    'upazila_id' => isset($location['upazila_id']) ? (string) $location['upazila_id'] : '',
                ],
                $revision->locations_snapshot ?? [],
            ),
            'meta_title' => $revision->meta_title ?? '',
            'meta_description' => $revision->meta_description ?? '',
            'canonical_url' => $revision->canonical_url ?? '',
            'is_sponsored' => $revision->is_sponsored,
            'sponsor_name' => $revision->sponsor_name ?? '',
            'allow_comments' => $article->allow_comments,
            'priority' => $article->priority,
        ];
    }
}
