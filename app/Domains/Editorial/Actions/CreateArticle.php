<?php

namespace App\Domains\Editorial\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Editorial\Enums\ArticleStatus;
use App\Domains\Editorial\Enums\ChangeType;
use App\Domains\Editorial\Enums\RevisionStatus;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Models\ArticleRevision;
use App\Domains\Editorial\Services\ArticleDraftDataBuilder;
use App\Domains\Identity\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;

class CreateArticle
{
    public function __construct(
        private readonly ArticleDraftDataBuilder $draftDataBuilder,
        private readonly AuditLogger $auditLogger,
    ) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public function handle(User $actor, array $data): Article
    {
        return DB::transaction(function () use ($actor, $data): Article {
            Gate::forUser($actor)->authorize('create', Article::class);
            $draftData = $this->draftDataBuilder->build($data);
            $article = Article::query()->create([
                ...$this->articleContent($draftData),
                'author_id' => $actor->getKey(),
                'status' => ArticleStatus::Draft,
                'priority' => (int) ($data['priority'] ?? 0),
                'allow_comments' => (bool) ($data['allow_comments'] ?? true),
            ]);

            $revision = ArticleRevision::query()->create([
                ...$draftData,
                'article_id' => $article->getKey(),
                'version_number' => 1,
                'status' => RevisionStatus::Draft,
                'change_type' => ChangeType::Initial,
                'edited_by' => $actor->getKey(),
            ]);

            $article->forceFill([
                'current_version_id' => $revision->getKey(),
            ])->save();

            $this->auditLogger->log('article.created', $article, null, [
                'revision_id' => $revision->getKey(),
                'title' => $revision->title,
                'slug' => $revision->slug,
                'status' => ArticleStatus::Draft->value,
            ]);

            return $article->refresh();
        });
    }

    /**
     * @param  array<string, mixed>  $draftData
     * @return array<string, mixed>
     */
    private function articleContent(array $draftData): array
    {
        return [
            'title' => $draftData['title'],
            'slug' => $draftData['slug'],
            'subtitle' => $draftData['subtitle'],
            'summary' => $draftData['summary'],
            'body' => $draftData['body'],
            'body_plain_text' => $draftData['body_plain_text'],
            'category_id' => $draftData['category_id'],
            'featured_media_id' => $draftData['featured_media_id'],
            'featured_image_caption' => $draftData['featured_image_caption'],
            'featured_image_credit' => $draftData['featured_image_credit'],
            'meta_title' => $draftData['meta_title'],
            'meta_description' => $draftData['meta_description'],
            'canonical_url' => $draftData['canonical_url'],
            'is_sponsored' => $draftData['is_sponsored'],
            'sponsor_name' => $draftData['sponsor_name'],
        ];
    }
}
