<?php

namespace App\Domains\Editorial\Services;

use App\Domains\Editorial\Models\Article;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class SaveArticleData
{
    public function __construct(private readonly ArticleDataBuilder $dataBuilder) {}

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    public function prepare(array $data): array
    {
        return $this->dataBuilder->build($data);
    }

    public function assertUniqueSlug(string $slug, ?Article $article = null): void
    {
        $query = Article::query()->where('slug', $slug);

        if ($article !== null) {
            $query->where('id', '<>', $article->getKey());
        }

        if ($query->exists()) {
            throw ValidationException::withMessages([
                'slug' => 'এই স্লাগটি অন্য একটি সংবাদের জন্য ব্যবহৃত হয়েছে।',
            ]);
        }
    }

    /**
     * @param  array<string, mixed>  $prepared
     * @param  array<string, mixed>  $data
     */
    public function hasChanges(Article $article, array $prepared, array $data): bool
    {
        $attributes = [
            'title' => $prepared['title'],
            'slug' => $prepared['slug'],
            'subtitle' => $prepared['subtitle'],
            'summary' => $prepared['summary'],
            'body' => $prepared['body'],
            'body_plain_text' => $prepared['body_plain_text'],
            'category_id' => $prepared['category_id'],
            'featured_media_id' => $prepared['featured_media_id'],
            'featured_image_caption' => $prepared['featured_image_caption'],
            'featured_image_credit' => $prepared['featured_image_credit'],
            'meta_title' => $prepared['meta_title'],
            'meta_description' => $prepared['meta_description'],
            'canonical_url' => $prepared['canonical_url'],
            'is_sponsored' => $prepared['is_sponsored'],
            'sponsor_name' => $prepared['sponsor_name'],
            'priority' => (int) ($data['priority'] ?? 0),
            'allow_comments' => (bool) ($data['allow_comments'] ?? true),
        ];

        foreach ($attributes as $key => $value) {
            if ($article->getAttribute($key) != $value) {
                return true;
            }
        }

        return $this->currentPivots($article) !== $this->preparedPivots($prepared);
    }

    /**
     * @param  array<string, mixed>  $prepared
     * @param  array<string, mixed>  $data
     */
    public function save(Article $article, array $prepared, array $data): void
    {
        $article->fill([
            'title' => $prepared['title'],
            'slug' => $prepared['slug'],
            'subtitle' => $prepared['subtitle'],
            'summary' => $prepared['summary'],
            'body' => $prepared['body'],
            'body_plain_text' => $prepared['body_plain_text'],
            'category_id' => $prepared['category_id'],
            'featured_media_id' => $prepared['featured_media_id'],
            'featured_image_caption' => $prepared['featured_image_caption'],
            'featured_image_credit' => $prepared['featured_image_credit'],
            'meta_title' => $prepared['meta_title'],
            'meta_description' => $prepared['meta_description'],
            'canonical_url' => $prepared['canonical_url'],
            'is_sponsored' => $prepared['is_sponsored'],
            'sponsor_name' => $prepared['sponsor_name'],
            'priority' => (int) ($data['priority'] ?? 0),
            'allow_comments' => (bool) ($data['allow_comments'] ?? true),
        ]);
        $article->save();

        $this->replacePivots($article, $prepared);
    }

    /**
     * @param  array<string, mixed>  $prepared
     */
    private function replacePivots(Article $article, array $prepared): void
    {
        $articleId = (int) $article->getKey();
        $now = now();

        foreach ([
            'article_categories',
            'article_tags',
            'article_authors',
            'article_media',
            'article_locations',
        ] as $table) {
            DB::table($table)->where('article_id', $articleId)->delete();
        }

        $categories = $prepared['categories_snapshot'];
        DB::table('article_categories')->insert(array_map(
            static fn (array $category): array => [
                'article_id' => $articleId,
                'category_id' => (int) $category['id'],
                'is_primary' => (bool) $category['is_primary'],
                'created_at' => $now,
            ],
            $categories,
        ));

        $tags = $prepared['tags_snapshot'];
        if ($tags !== []) {
            DB::table('article_tags')->insert(array_map(
                static fn (array $tag): array => [
                    'article_id' => $articleId,
                    'tag_id' => (int) $tag['id'],
                ],
                $tags,
            ));
        }

        $authors = $prepared['authors_snapshot'];
        if ($authors !== []) {
            DB::table('article_authors')->insert(array_map(
                static fn (array $author): array => [
                    'article_id' => $articleId,
                    'contributor_id' => (int) $author['contributor_id'],
                    'author_order' => (int) $author['order'],
                    'contribution' => $author['contribution'],
                ],
                $authors,
            ));
        }

        $media = $prepared['media_snapshot'];
        if ($media !== []) {
            DB::table('article_media')->insert(array_map(
                static fn (array $item): array => [
                    'article_id' => $articleId,
                    'media_id' => $item['media_id'] === null ? null : (int) $item['media_id'],
                    'external_video_id' => $item['external_video_id'] === null
                        ? null
                        : (int) $item['external_video_id'],
                    'display_order' => (int) $item['order'],
                    'caption_override' => $item['caption_override'],
                    'created_at' => $now,
                ],
                $media,
            ));
        }

        $locations = $prepared['locations_snapshot'];
        if ($locations !== []) {
            DB::table('article_locations')->insert(array_map(
                static fn (array $location): array => [
                    'article_id' => $articleId,
                    'division_id' => (int) $location['division_id'],
                    'district_id' => $location['district_id'] === null
                        ? null
                        : (int) $location['district_id'],
                    'upazila_id' => $location['upazila_id'] === null
                        ? null
                        : (int) $location['upazila_id'],
                    'created_at' => $now,
                ],
                $locations,
            ));
        }
    }

    /**
     * @return array<string, array<int, array<string, mixed>>>
     */
    private function currentPivots(Article $article): array
    {
        $articleId = $article->getKey();

        return [
            'categories' => DB::table('article_categories')
                ->where('article_id', $articleId)
                ->orderBy('category_id')
                ->get(['category_id', 'is_primary'])
                ->map(static fn (object $row): array => [
                    'id' => (int) $row->category_id,
                    'is_primary' => (bool) $row->is_primary,
                ])->all(),
            'tags' => DB::table('article_tags')
                ->where('article_id', $articleId)
                ->orderBy('tag_id')
                ->get(['tag_id'])
                ->map(static fn (object $row): array => ['id' => (int) $row->tag_id])
                ->all(),
            'authors' => DB::table('article_authors')
                ->where('article_id', $articleId)
                ->orderBy('author_order')
                ->get(['contributor_id', 'author_order', 'contribution'])
                ->map(static fn (object $row): array => [
                    'contributor_id' => (int) $row->contributor_id,
                    'order' => (int) $row->author_order,
                    'contribution' => $row->contribution,
                ])->all(),
            'media' => DB::table('article_media')
                ->where('article_id', $articleId)
                ->orderBy('display_order')
                ->get(['media_id', 'external_video_id', 'display_order', 'caption_override'])
                ->map(static fn (object $row): array => [
                    'media_id' => $row->media_id === null ? null : (int) $row->media_id,
                    'external_video_id' => $row->external_video_id === null
                        ? null
                        : (int) $row->external_video_id,
                    'order' => (int) $row->display_order,
                    'caption_override' => $row->caption_override,
                ])->all(),
            'locations' => DB::table('article_locations')
                ->where('article_id', $articleId)
                ->orderBy('division_id')
                ->orderBy('district_id')
                ->orderBy('upazila_id')
                ->get(['division_id', 'district_id', 'upazila_id'])
                ->map(static fn (object $row): array => [
                    'division_id' => (int) $row->division_id,
                    'district_id' => $row->district_id === null ? null : (int) $row->district_id,
                    'upazila_id' => $row->upazila_id === null ? null : (int) $row->upazila_id,
                ])->all(),
        ];
    }

    /**
     * @param  array<string, mixed>  $prepared
     * @return array<string, array<int, array<string, mixed>>>
     */
    private function preparedPivots(array $prepared): array
    {
        $categories = $prepared['categories_snapshot'];
        $tags = $prepared['tags_snapshot'];
        $authors = $prepared['authors_snapshot'];
        $media = $prepared['media_snapshot'];
        $locations = $prepared['locations_snapshot'];

        usort($categories, static fn (array $left, array $right): int => (int) $left['id'] <=> (int) $right['id']);
        usort($tags, static fn (array $left, array $right): int => (int) $left['id'] <=> (int) $right['id']);
        usort($locations, static fn (array $left, array $right): int => [
            (int) $left['division_id'],
            (int) ($left['district_id'] ?? 0),
            (int) ($left['upazila_id'] ?? 0),
        ] <=> [
            (int) $right['division_id'],
            (int) ($right['district_id'] ?? 0),
            (int) ($right['upazila_id'] ?? 0),
        ]);

        return [
            'categories' => array_map(static fn (array $row): array => [
                'id' => (int) $row['id'],
                'is_primary' => (bool) $row['is_primary'],
            ], $categories),
            'tags' => array_map(static fn (array $row): array => ['id' => (int) $row['id']], $tags),
            'authors' => array_map(static fn (array $row): array => [
                'contributor_id' => (int) $row['contributor_id'],
                'order' => (int) $row['order'],
                'contribution' => $row['contribution'],
            ], $authors),
            'media' => array_map(static fn (array $row): array => [
                'media_id' => $row['media_id'] === null ? null : (int) $row['media_id'],
                'external_video_id' => $row['external_video_id'] === null
                    ? null
                    : (int) $row['external_video_id'],
                'order' => (int) $row['order'],
                'caption_override' => $row['caption_override'],
            ], $media),
            'locations' => array_map(static fn (array $row): array => [
                'division_id' => (int) $row['division_id'],
                'district_id' => $row['district_id'] === null ? null : (int) $row['district_id'],
                'upazila_id' => $row['upazila_id'] === null ? null : (int) $row['upazila_id'],
            ], $locations),
        ];
    }
}
