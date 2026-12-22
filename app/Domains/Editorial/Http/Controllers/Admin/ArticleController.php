<?php

namespace App\Domains\Editorial\Http\Controllers\Admin;

use App\Domains\Contributors\Models\Contributor;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Models\Correction;
use App\Domains\Geography\Models\District;
use App\Domains\Geography\Models\Division;
use App\Domains\Geography\Models\Upazila;
use App\Domains\Identity\Enums\AdminPermission;
use App\Domains\Identity\Models\User;
use App\Domains\Media\Models\ExternalVideo;
use App\Domains\Media\Models\Media;
use App\Domains\Taxonomy\Enums\CategoryKind;
use App\Domains\Taxonomy\Models\Category;
use App\Domains\Taxonomy\Models\Tag;
use Carbon\CarbonImmutable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class ArticleController
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        abort_unless($user instanceof User, 403);

        $filters = $request->validate([
            'scope' => ['nullable', Rule::in(['mine', 'all'])],
            'view' => ['nullable', Rule::in(['active', 'deleted'])],
            'status' => ['nullable', Rule::in([
                ArticleStatus::Scheduled->value,
                ArticleStatus::Published->value,
                ArticleStatus::Archived->value,
            ])],
            'category_id' => ['nullable', 'integer', Rule::exists('categories', 'id')],
            'author_id' => ['nullable', 'integer', Rule::exists('users', 'id')],
            'date_from' => ['nullable', 'date'],
            'date_to' => ['nullable', 'date', 'after_or_equal:date_from'],
            'search' => ['nullable', 'string', 'max:500'],
        ]);
        $deletedView = ($filters['view'] ?? 'active') === 'deleted';
        $canDelete = $user->hasPermission(AdminPermission::ArticlesDelete);
        abort_unless(! $deletedView || $canDelete, 403);

        $sortColumns = [
            'published_at' => 'published_at',
            'go_live_at' => 'go_live_at',
            'updated_at' => 'updated_at',
            'created_at' => 'created_at',
            'title' => 'title',
        ];
        $requestedSort = $request->query('sort');
        $requestedDirection = $request->query('direction');
        $validSort = is_string($requestedSort) && isset($sortColumns[$requestedSort]);
        $validDirection = is_string($requestedDirection)
            && in_array($requestedDirection, ['asc', 'desc'], true);
        $sort = $validSort && $validDirection ? $requestedSort : 'published_at';
        $direction = $validSort && $validDirection ? $requestedDirection : 'desc';

        $scope = $filters['scope'] ?? 'all';
        $query = ($deletedView ? Article::onlyTrashed() : Article::query())
            ->when(! $deletedView, fn (Builder $builder): Builder => $builder->whereIn('status', [
                ArticleStatus::Scheduled->value,
                ArticleStatus::Published->value,
                ArticleStatus::Archived->value,
            ]))
            ->with(['author:id,name', 'authors:id,name', 'category:id,name'])
            ->when($scope === 'mine', fn (Builder $builder): Builder => $builder->where('author_id', $user->getKey()))
            ->when(isset($filters['status']), fn (Builder $builder): Builder => $builder->where('status', $filters['status']))
            ->when(isset($filters['category_id']), fn (Builder $builder): Builder => $builder->where('category_id', $filters['category_id']))
            ->when(isset($filters['author_id']), fn (Builder $builder): Builder => $builder->where('author_id', $filters['author_id']))
            ->when(isset($filters['date_from']), fn (Builder $builder): Builder => $builder->whereDate('published_at', '>=', $filters['date_from']))
            ->when(isset($filters['date_to']), fn (Builder $builder): Builder => $builder->whereDate('published_at', '<=', $filters['date_to']))
            ->when(isset($filters['search']) && $filters['search'] !== '', fn (Builder $builder): Builder => $builder->where('title', 'like', '%'.$filters['search'].'%'))
            ->orderBy($sortColumns[$sort], $direction)
            ->orderByDesc('id');

        $articles = $query->paginate(20)->withQueryString();
        $articles->through(static fn (Article $article): array => [
            'id' => (int) $article->getKey(),
            'title' => $article->title,
            'slug' => $article->slug,
            'status' => $article->status->value,
            'author_name' => $article->author?->name,
            'byline' => $article->authors->pluck('name')->implode(' · '),
            'category_name' => $article->category?->name,
            'published_at' => $article->published_at?->toIso8601String(),
            'go_live_at' => $article->go_live_at?->toIso8601String(),
            'content_updated_at' => $article->content_updated_at?->toIso8601String(),
            'created_at' => $article->created_at?->toIso8601String(),
            'updated_at' => $article->updated_at?->toIso8601String(),
            'deleted_at' => $article->deleted_at?->toIso8601String(),
            'edit_url' => $article->trashed() ? null : route('admin.articles.edit', $article),
            'show_url' => $article->trashed() ? null : route('admin.articles.show', $article),
        ]);

        return Inertia::render('admin/articles/index', [
            'articles' => $articles,
            'filters' => [
                'view' => $deletedView ? 'deleted' : 'active',
                'scope' => $scope,
                'status' => $filters['status'] ?? '',
                'category_id' => $filters['category_id'] ?? '',
                'author_id' => $filters['author_id'] ?? '',
                'date_from' => $filters['date_from'] ?? '',
                'date_to' => $filters['date_to'] ?? '',
                'search' => $filters['search'] ?? '',
                'sort' => $sort,
                'direction' => $direction,
            ],
            'canSeeAll' => true,
            'canDelete' => $canDelete,
            'statusOptions' => array_map(
                static fn (ArticleStatus $status): array => [
                    'value' => $status->value,
                    'label' => $status->label(),
                ],
                [
                    ArticleStatus::Scheduled,
                    ArticleStatus::Published,
                    ArticleStatus::Archived,
                ],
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
                'status' => ArticleStatus::Published->value,
                'published_at' => '',
                'go_live_at' => '',
            ],
            'featuredMedia' => null,
            'status' => ArticleStatus::Published->value,
            'isEditing' => false,
        ]);
    }

    public function edit(Article $article): Response
    {
        abort_unless(in_array($article->status, [
            ArticleStatus::Scheduled,
            ArticleStatus::Published,
            ArticleStatus::Archived,
        ], true), 404);
        Gate::authorize('updateDirectly', $article);
        $article->loadMissing([
            'categories',
            'tags',
            'authors',
            'locations.division',
            'locations.district',
            'locations.upazila',
            'featuredMedia',
        ]);

        return Inertia::render('admin/articles/edit', [
            ...$this->formOptions($article),
            'defaults' => $this->directDefaults($article),
            'featuredMedia' => $this->featuredMediaData($article),
            'articleId' => (int) $article->getKey(),
            'status' => $article->status->value,
            'publication' => $this->directPublicationData($article),
            'isEditing' => true,
        ]);
    }

    public function show(Article $article): Response
    {
        Gate::authorize('view', $article);
        abort_unless(in_array($article->status, [
            ArticleStatus::Scheduled,
            ArticleStatus::Published,
            ArticleStatus::Archived,
        ], true), 404);
        $article->loadMissing([
            'category',
            'categories',
            'tags',
            'authors',
            'locations.division',
            'locations.district',
            'locations.upazila',
        ]);

        return Inertia::render('admin/articles/show', [
            'article' => [
                'id' => (int) $article->getKey(),
                'status' => $article->status->value,
                'author_name' => $article->author?->name,
                'published_at' => $article->published_at?->toIso8601String(),
                'go_live_at' => $article->go_live_at?->toIso8601String(),
                'content_updated_at' => $article->content_updated_at?->toIso8601String(),
            ],
            'content' => [
                'title' => $article->title,
                'slug' => $article->slug,
                'subtitle' => $article->subtitle,
                'summary' => $article->summary,
                'body' => $article->body,
                'body_plain_text' => $article->body_plain_text,
                'category_name' => $article->category?->name,
                ...$this->directSnapshots($article),
                'meta_title' => $article->meta_title,
                'meta_description' => $article->meta_description,
                'canonical_url' => $article->canonical_url,
                'is_sponsored' => $article->is_sponsored,
                'sponsor_name' => $article->sponsor_name,
            ],
            'canEdit' => Gate::allows('updateDirectly', $article),
            'canCorrect' => Gate::allows('correct', $article),
            'canDelete' => Gate::allows('delete', $article),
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
            'publication' => $this->directPublicationData($article),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function directDefaults(Article $article): array
    {
        return [
            'title' => $article->title,
            'slug' => $article->slug ?? '',
            'subtitle' => $article->subtitle ?? '',
            'summary' => $article->summary ?? '',
            'body' => $article->body ?? ['type' => 'doc', 'content' => [['type' => 'paragraph']]],
            'primary_category_id' => (string) $article->category_id,
            'secondary_category_ids' => DB::table('article_categories')
                ->where('article_id', $article->getKey())
                ->where('is_primary', false)
                ->orderBy('category_id')
                ->pluck('category_id')
                ->map(static fn (int|string $categoryId): string => (string) $categoryId)
                ->values()
                ->all(),
            'tag_ids' => $article->tags
                ->map(static fn (Tag $tag): string => (string) $tag->getKey())
                ->values()
                ->all(),
            'authors' => DB::table('article_authors')
                ->where('article_id', $article->getKey())
                ->orderBy('author_order')
                ->get(['contributor_id', 'contribution'])
                ->map(static fn (object $author): array => [
                    'contributor_id' => (string) $author->contributor_id,
                    'contribution' => $author->contribution === null ? '' : (string) $author->contribution,
                ])
                ->values()
                ->all(),
            'featured_media_id' => $article->featured_media_id,
            'featured_image_caption' => $article->featured_image_caption ?? '',
            'featured_image_credit' => $article->featured_image_credit ?? '',
            'attached_media' => $this->liveMediaSnapshot($article),
            'locations' => $article->locations
                ->map(static fn ($location): array => [
                    'division_id' => (string) $location->division_id,
                    'district_id' => $location->district_id === null ? '' : (string) $location->district_id,
                    'upazila_id' => $location->upazila_id === null ? '' : (string) $location->upazila_id,
                ])
                ->all(),
            'meta_title' => $article->meta_title ?? '',
            'meta_description' => $article->meta_description ?? '',
            'canonical_url' => $article->canonical_url ?? '',
            'is_sponsored' => $article->is_sponsored,
            'sponsor_name' => $article->sponsor_name ?? '',
            'allow_comments' => $article->allow_comments,
            'priority' => $article->priority,
            'status' => $article->status->value,
            'published_at' => $this->datetimeLocal($article->published_at),
            'go_live_at' => $this->datetimeLocal($article->go_live_at),
        ];
    }

    /**
     * @return array<string, array<int, array<string, mixed>>>
     */
    private function directSnapshots(Article $article): array
    {
        return [
            'categories_snapshot' => DB::table('article_categories')
                ->join('categories', 'categories.id', '=', 'article_categories.category_id')
                ->where('article_categories.article_id', $article->getKey())
                ->orderByDesc('article_categories.is_primary')
                ->orderBy('categories.id')
                ->get([
                    'categories.id',
                    'categories.name',
                    'categories.slug',
                    'article_categories.is_primary',
                ])
                ->map(static fn (object $category): array => [
                    'id' => (int) $category->id,
                    'name' => (string) $category->name,
                    'slug' => (string) $category->slug,
                    'is_primary' => (bool) $category->is_primary,
                ])
                ->values()
                ->all(),
            'tags_snapshot' => $article->tags
                ->map(static fn (Tag $tag): array => [
                    'id' => (int) $tag->getKey(),
                    'name' => $tag->name,
                    'slug' => $tag->slug,
                ])
                ->values()
                ->all(),
            'authors_snapshot' => DB::table('article_authors')
                ->join('contributors', 'contributors.id', '=', 'article_authors.contributor_id')
                ->where('article_authors.article_id', $article->getKey())
                ->orderBy('article_authors.author_order')
                ->get([
                    'contributors.id',
                    'contributors.name',
                    'contributors.slug',
                    'article_authors.author_order',
                    'article_authors.contribution',
                ])
                ->map(static fn (object $contributor): array => [
                    'contributor_id' => (int) $contributor->id,
                    'name' => (string) $contributor->name,
                    'slug' => (string) $contributor->slug,
                    'order' => (int) $contributor->author_order,
                    'contribution' => $contributor->contribution === null
                        ? null
                        : (string) $contributor->contribution,
                ])
                ->values()
                ->all(),
            'media_snapshot' => $this->liveMediaSnapshot($article),
            'locations_snapshot' => $article->locations
                ->map(static fn ($location): array => [
                    'division_id' => (int) $location->division_id,
                    'district_id' => $location->district_id === null ? null : (int) $location->district_id,
                    'upazila_id' => $location->upazila_id === null ? null : (int) $location->upazila_id,
                    'names' => array_filter([
                        'division' => $location->division?->name,
                        'district' => $location->district?->name,
                        'upazila' => $location->upazila?->name,
                    ], static fn (?string $name): bool => $name !== null),
                ])
                ->all(),
        ];
    }

    /**
     * @return list<array{media_id: int|null, external_video_id: int|null, order: int, caption_override: string|null}>
     */
    private function liveMediaSnapshot(Article $article): array
    {
        return array_values(DB::table('article_media')
            ->where('article_id', $article->getKey())
            ->orderBy('display_order')
            ->get(['media_id', 'external_video_id', 'display_order', 'caption_override'])
            ->map(static fn (object $item): array => [
                'media_id' => $item->media_id === null ? null : (int) $item->media_id,
                'external_video_id' => $item->external_video_id === null
                    ? null
                    : (int) $item->external_video_id,
                'order' => (int) $item->display_order,
                'caption_override' => $item->caption_override === null
                    ? null
                    : (string) $item->caption_override,
            ])
            ->all());
    }

    /**
     * @return array{id: int, url: string, variants: array<int|string, string>, alt: string|null, caption: string|null, credit: string|null, width: int|null, height: int|null, media_type: string, original_name: string}|null
     */
    private function featuredMediaData(Article $article): ?array
    {
        $media = $article->featuredMedia;

        return $media === null ? null : [
            'id' => (int) $media->getKey(),
            'url' => $media->url,
            'variants' => $media->variantUrls(),
            'alt' => $media->alt_text,
            'caption' => $media->caption,
            'credit' => $media->credit,
            'width' => $media->width,
            'height' => $media->height,
            'media_type' => $media->media_type->value,
            'original_name' => $media->original_name,
        ];
    }

    private function datetimeLocal(?CarbonImmutable $date): string
    {
        return $date?->setTimezone('Asia/Dhaka')->format('Y-m-d\TH:i') ?? '';
    }

    /**
     * @return array<string, mixed>
     */
    private function directPublicationData(Article $article): array
    {
        return [
            'published_at' => $article->published_at?->toIso8601String(),
            'go_live_at' => $article->go_live_at?->toIso8601String(),
            'can' => [
                'publish' => $article->status === ArticleStatus::Scheduled,
                'archive' => in_array($article->status, [ArticleStatus::Published, ArticleStatus::Scheduled], true),
            ],
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function formOptions(?Article $article = null): array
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
        $mediaSnapshot = $article === null ? [] : $this->liveMediaSnapshot($article);
        $mediaIds = collect($mediaSnapshot)
            ->pluck('media_id')
            ->filter()
            ->map(static fn (mixed $id): int => (int) $id)
            ->all();
        $mediaById = Media::query()->whereIn('id', $mediaIds)->get()->keyBy('id');
        $externalVideoIds = collect($mediaSnapshot)
            ->pluck('external_video_id')
            ->filter()
            ->map(static fn (mixed $id): int => (int) $id)
            ->all();
        $videosById = ExternalVideo::query()->whereIn('id', $externalVideoIds)->get()->keyBy('id');
        $attachedMedia = [];

        foreach ($mediaSnapshot as $attachment) {
            $mediaId = $attachment['media_id'];
            $videoId = $attachment['external_video_id'];
            $source = $mediaId !== null ? $mediaById->get($mediaId) : $videosById->get($videoId);
            $attachedMedia[] = [
                ...$attachment,
                'label' => $source instanceof Media
                    ? $source->original_name
                    : ($source instanceof ExternalVideo ? $source->title : __('admin.labels.media_file')),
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
        ];
    }
}
