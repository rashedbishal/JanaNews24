<?php

namespace App\Domains\Editorial\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Enums\ChangeType;
use App\Domains\Editorial\Enums\RevisionStatus;
use App\Domains\Editorial\Events\ArticlePublished;
use App\Domains\Editorial\Exceptions\ArticleWorkflowException;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Models\ArticleRevision;
use App\Domains\Editorial\Models\ArticleSlugHistory;
use App\Domains\Editorial\Models\ArticleWorkflow;
use App\Domains\Geography\Models\District;
use App\Domains\Geography\Models\Division;
use App\Domains\Geography\Models\Upazila;
use App\Domains\Identity\Models\User;
use App\Domains\Taxonomy\Enums\CategoryKind;
use App\Domains\Taxonomy\Models\Category;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

class PublishRevision
{
    public function __construct(private readonly AuditLogger $auditLogger) {}

    public function handle(Article $article, int $revisionId, ?User $actor = null): Article
    {
        return DB::transaction(function () use ($article, $revisionId, $actor): Article {
            $lockedArticle = Article::query()->whereKey($article->getKey())->lockForUpdate()->firstOrFail();
            $revision = ArticleRevision::query()
                ->whereKey($revisionId)
                ->where('article_id', $lockedArticle->getKey())
                ->lockForUpdate()
                ->first();

            if (
                ! $revision instanceof ArticleRevision
                || $revision->status !== RevisionStatus::Approved
                || (int) $lockedArticle->pending_revision_id !== (int) $revision->getKey()
                || ! in_array($lockedArticle->status, [
                    ArticleStatus::Approved,
                    ArticleStatus::Scheduled,
                    ArticleStatus::Published,
                ], true)
            ) {
                throw ArticleWorkflowException::invalidRevision('প্রকাশের জন্য অনুমোদিত অপেক্ষমাণ সংস্করণটি পাওয়া যায়নি।');
            }

            if ($actor !== null) {
                Gate::forUser($actor)->authorize('articles.publish');
            }

            return $this->publishLocked($lockedArticle, $revision, $actor, 'publish');
        });
    }

    public function publishMinorEdit(
        Article $article,
        int $revisionId,
        User $actor,
        string $remarks,
    ): Article {
        return DB::transaction(function () use ($article, $revisionId, $actor, $remarks): Article {
            $lockedArticle = Article::query()->whereKey($article->getKey())->lockForUpdate()->firstOrFail();
            $revision = ArticleRevision::query()
                ->whereKey($revisionId)
                ->where('article_id', $lockedArticle->getKey())
                ->lockForUpdate()
                ->first();

            if (
                ! $revision instanceof ArticleRevision
                || $revision->status !== RevisionStatus::Approved
                || $revision->change_type !== ChangeType::Minor
                || (int) $lockedArticle->pending_revision_id !== (int) $revision->getKey()
                || $lockedArticle->status !== ArticleStatus::Published
            ) {
                throw ArticleWorkflowException::invalidRevision('তাৎক্ষণিক প্রকাশের জন্য সামান্য পরিবর্তনের অনুমোদিত সংস্করণটি পাওয়া যায়নি।');
            }

            Gate::forUser($actor)->authorize('articles.edit_published');

            return $this->publishLocked($lockedArticle, $revision, $actor, 'minor_edit_published', $remarks);
        });
    }

    public function restoreArchived(Article $article, User $actor): Article
    {
        return DB::transaction(function () use ($article, $actor): Article {
            $lockedArticle = Article::query()->whereKey($article->getKey())->lockForUpdate()->firstOrFail();
            Gate::forUser($actor)->authorize('articles.archive');
            Gate::forUser($actor)->authorize('articles.publish');

            if ($lockedArticle->status !== ArticleStatus::Archived || $lockedArticle->published_version_id === null) {
                throw ArticleWorkflowException::invalidTransition('restore', $lockedArticle->status->value);
            }

            $revision = ArticleRevision::query()
                ->whereKey($lockedArticle->published_version_id)
                ->where('article_id', $lockedArticle->getKey())
                ->where('status', RevisionStatus::Published->value)
                ->lockForUpdate()
                ->first();

            if (! $revision instanceof ArticleRevision) {
                throw ArticleWorkflowException::invalidRevision('পুনরুদ্ধারের জন্য প্রকাশিত সংস্করণটি পাওয়া যায়নি।');
            }

            return $this->publishLocked($lockedArticle, $revision, $actor, 'restore');
        });
    }

    private function publishLocked(
        Article $article,
        ArticleRevision $revision,
        ?User $actor,
        string $action,
        ?string $remarks = null,
    ): Article {
        $this->validateRevisionSnapshots($revision);
        $wasPublished = $article->published_version_id !== null;
        $oldPublishedRevision = $wasPublished
            ? ArticleRevision::query()->whereKey($article->published_version_id)->lockForUpdate()->first()
            : null;
        $oldSlug = $article->slug;
        $fromStatus = $article->status->value;
        $now = now();

        $article->fill([
            'title' => $revision->title,
            'slug' => $revision->slug,
            'subtitle' => $revision->subtitle,
            'summary' => $revision->summary,
            'body' => $revision->body,
            'body_plain_text' => $revision->body_plain_text,
            'category_id' => $revision->category_id,
            'featured_media_id' => $revision->featured_media_id,
            'featured_image_caption' => $revision->featured_image_caption,
            'featured_image_credit' => $revision->featured_image_credit,
            'meta_title' => $revision->meta_title,
            'meta_description' => $revision->meta_description,
            'canonical_url' => $revision->canonical_url,
            'is_sponsored' => $revision->is_sponsored,
            'sponsor_name' => $revision->sponsor_name,
        ]);

        $this->replaceLivePivots($article, $revision);

        if ($oldPublishedRevision instanceof ArticleRevision && $oldPublishedRevision->isNot($revision)) {
            $oldPublishedRevision->status = RevisionStatus::Superseded;
            $oldPublishedRevision->save();
        }

        if ($revision->status !== RevisionStatus::Published) {
            $revision->status = RevisionStatus::Published;
            $revision->published_by = $actor?->getKey();
            $revision->published_at = $now;
            $revision->save();
        }

        $article->status = ArticleStatus::Published;
        $article->published_version_id = $revision->getKey();
        if ($action !== 'restore') {
            $article->pending_revision_id = null;
        }
        if ((int) $article->current_version_id === (int) $revision->getKey()) {
            $article->current_version_id = $revision->getKey();
        }
        $article->published_at ??= $now;
        if ($wasPublished && in_array($action, ['publish', 'minor_edit_published'], true)) {
            $article->content_updated_at = $now;
        }
        $article->scheduled_at = null;
        $article->save();

        if ($wasPublished && $oldSlug !== $revision->slug) {
            ArticleSlugHistory::query()->create([
                'article_id' => $article->getKey(),
                'old_slug' => $oldSlug,
                'new_slug' => $revision->slug,
                'changed_by' => $actor?->getKey(),
                'created_at' => $now,
            ]);
        }

        ArticleWorkflow::query()->create([
            'article_id' => $article->getKey(),
            'revision_id' => $revision->getKey(),
            'actor_id' => $actor?->getKey(),
            'from_status' => $fromStatus,
            'to_status' => ArticleStatus::Published->value,
            'action' => $action,
            'remarks' => $remarks,
            'created_at' => $now,
        ]);
        $this->auditLogger->log(
            $action === 'restore' ? 'article.restored' : ($action === 'minor_edit_published' ? 'article.minor_edit_published' : 'article.published'),
            $article,
            null,
            [
                'revision_id' => $revision->getKey(),
                'action' => $action,
                'slug' => $revision->slug,
            ],
        );

        DB::afterCommit(static function () use ($article, $revision, $actor): void {
            ArticlePublished::dispatch(
                (int) $article->getKey(),
                (int) $revision->getKey(),
                $actor?->getKey() === null ? null : (int) $actor->getKey(),
            );
        });

        return $article->refresh();
    }

    private function replaceLivePivots(Article $article, ArticleRevision $revision): void
    {
        DB::table('article_categories')->where('article_id', $article->getKey())->delete();
        DB::table('article_tags')->where('article_id', $article->getKey())->delete();
        DB::table('article_authors')->where('article_id', $article->getKey())->delete();
        DB::table('article_media')->where('article_id', $article->getKey())->delete();
        DB::table('article_locations')->where('article_id', $article->getKey())->delete();

        $now = now();
        $categories = $revision->categories_snapshot ?? [];
        $categoryRows = array_map(static fn (array $category): array => [
            'article_id' => $article->getKey(),
            'category_id' => (int) $category['id'],
            'is_primary' => (bool) $category['is_primary'],
            'created_at' => $now,
        ], $categories);
        DB::table('article_categories')->insert($categoryRows);

        $tags = $revision->tags_snapshot ?? [];
        if ($tags !== []) {
            DB::table('article_tags')->insert(array_map(static fn (array $tag): array => [
                'article_id' => $article->getKey(),
                'tag_id' => (int) $tag['id'],
            ], $tags));
        }

        $authors = $revision->authors_snapshot ?? [];
        if ($authors !== []) {
            DB::table('article_authors')->insert(array_map(static fn (array $author): array => [
                'article_id' => $article->getKey(),
                'contributor_id' => (int) $author['contributor_id'],
                'author_order' => (int) $author['order'],
                'contribution' => $author['contribution'] ?? null,
            ], $authors));
        }

        $media = $revision->media_snapshot ?? [];
        if ($media !== []) {
            DB::table('article_media')->insert(array_map(static fn (array $item): array => [
                'article_id' => $article->getKey(),
                'media_id' => isset($item['media_id']) ? (int) $item['media_id'] : null,
                'external_video_id' => isset($item['external_video_id'])
                    ? (int) $item['external_video_id']
                    : null,
                'display_order' => (int) $item['order'],
                'caption_override' => $item['caption_override'] ?? null,
                'created_at' => $now,
            ], $media));
        }

        $locations = $revision->locations_snapshot ?? [];
        if ($locations !== []) {
            DB::table('article_locations')->insert(array_map(static fn (array $location): array => [
                'article_id' => $article->getKey(),
                'division_id' => (int) $location['division_id'],
                'district_id' => isset($location['district_id']) ? (int) $location['district_id'] : null,
                'upazila_id' => isset($location['upazila_id']) ? (int) $location['upazila_id'] : null,
                'created_at' => $now,
            ], $locations));
        }
    }

    private function validateRevisionSnapshots(ArticleRevision $revision): void
    {
        if (blank($revision->slug) || $revision->category_id === null) {
            throw ValidationException::withMessages([
                'revision' => 'প্রকাশের আগে স্লাগ ও প্রাথমিক বিভাগ নির্ধারণ করুন।',
            ]);
        }

        $category = Category::query()
            ->whereKey($revision->category_id)
            ->where('kind', CategoryKind::Editorial->value)
            ->where('is_active', true)
            ->first();
        $categories = $revision->categories_snapshot ?? [];
        $primary = array_values(array_filter(
            $categories,
            static fn (mixed $item): bool => is_array($item) && ($item['is_primary'] ?? false) === true,
        ));

        if (
            $category === null
            || count($primary) !== 1
            || (int) ($primary[0]['id'] ?? 0) !== (int) $revision->category_id
            || $categories === []
        ) {
            throw ValidationException::withMessages([
                'categories' => 'প্রকাশের জন্য একটি বৈধ প্রাথমিক সম্পাদকীয় বিভাগ আবশ্যক।',
            ]);
        }

        foreach ([
            'categories' => [$categories, 'categories', 'id'],
            'tags' => [$revision->tags_snapshot ?? [], 'tags', 'id'],
            'authors' => [$revision->authors_snapshot ?? [], 'contributors', 'contributor_id'],
        ] as $field => [$items, $table, $key]) {
            if (count($items) !== count(array_filter($items, 'is_array'))) {
                throw ValidationException::withMessages([$field => 'সংস্করণের সম্পর্কিত তথ্য সঠিক নয়।']);
            }

            $ids = array_map(static fn (array $item): int => (int) ($item[$key] ?? 0), $items);
            if (in_array(0, $ids, true) || count($ids) !== count(array_unique($ids))) {
                throw ValidationException::withMessages([$field => 'সংস্করণে পুনরাবৃত্ত বা অবৈধ রেফারেন্স রয়েছে।']);
            }
            $referenceCount = $table === 'categories'
                ? Category::query()->whereIn('id', $ids)->where('kind', CategoryKind::Editorial->value)->count()
                : DB::table($table)->whereIn('id', $ids)->count();
            if ($ids !== [] && $referenceCount !== count($ids)) {
                throw ValidationException::withMessages([$field => 'সংস্করণের একটি রেফারেন্স আর উপলভ্য নেই।']);
            }
        }

        if (($revision->authors_snapshot ?? []) === []) {
            throw ValidationException::withMessages(['authors' => 'প্রকাশের আগে অন্তত একজন লেখক আবশ্যক।']);
        }

        foreach ($revision->media_snapshot ?? [] as $item) {
            $mediaId = isset($item['media_id']) ? (int) $item['media_id'] : null;
            $videoId = isset($item['external_video_id']) ? (int) $item['external_video_id'] : null;
            if (($mediaId === null) === ($videoId === null)) {
                throw ValidationException::withMessages(['media' => 'সংযুক্ত মিডিয়ার উৎস সঠিক নয়।']);
            }
            $table = $mediaId !== null ? 'media' : 'external_videos';
            $id = $mediaId ?? $videoId;
            $query = DB::table($table)->where('id', $id)->whereNull('deleted_at');
            if (! $query->exists()) {
                throw ValidationException::withMessages(['media' => 'সংস্করণের একটি মিডিয়া আর উপলভ্য নেই।']);
            }
        }

        foreach ($revision->locations_snapshot ?? [] as $location) {
            $divisionId = (int) ($location['division_id'] ?? 0);
            $districtId = isset($location['district_id']) ? (int) $location['district_id'] : null;
            $upazilaId = isset($location['upazila_id']) ? (int) $location['upazila_id'] : null;
            if (
                $divisionId === 0
                || ! Division::query()->whereKey($divisionId)->exists()
                || ($districtId !== null && ! District::query()->whereKey($districtId)->where('division_id', $divisionId)->exists())
                || ($upazilaId !== null && (
                    $districtId === null
                    || ! Upazila::query()->whereKey($upazilaId)->where('district_id', $districtId)->exists()
                ))
            ) {
                throw ValidationException::withMessages(['locations' => 'সংস্করণের ভৌগোলিক তথ্য সঠিক নয়।']);
            }
        }
    }
}
