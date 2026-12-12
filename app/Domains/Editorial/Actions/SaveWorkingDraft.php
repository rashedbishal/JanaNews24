<?php

namespace App\Domains\Editorial\Actions;

use App\Domains\Audit\Services\AuditLogger;
use App\Domains\Editorial\Enums\RevisionStatus;
use App\Domains\Editorial\Models\Article;
use App\Domains\Editorial\Models\ArticleRevision;
use App\Domains\Editorial\Services\ArticleDraftDataBuilder;
use App\Domains\Identity\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Validation\ValidationException;

class SaveWorkingDraft
{
    public function __construct(
        private readonly ArticleDraftDataBuilder $draftDataBuilder,
        private readonly AuditLogger $auditLogger,
    ) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public function handle(Article $article, User $actor, array $data): ArticleRevision
    {
        return DB::transaction(function () use ($article, $actor, $data): ArticleRevision {
            $lockedArticle = Article::query()
                ->whereKey($article->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            Gate::forUser($actor)->authorize('update', $lockedArticle);

            $revision = ArticleRevision::query()
                ->whereKey($lockedArticle->current_version_id)
                ->where('article_id', $lockedArticle->getKey())
                ->lockForUpdate()
                ->first();

            if ($revision === null || $revision->status !== RevisionStatus::Draft) {
                throw ValidationException::withMessages([
                    'article' => 'সম্পাদনার জন্য কার্যকর খসড়া পাওয়া যায়নি।',
                ]);
            }

            $draftData = $this->draftDataBuilder->build($data);
            $oldValues = [
                'title' => $revision->title,
                'slug' => $revision->slug,
                'category_id' => $revision->category_id,
                'body_plain_text_length' => mb_strlen($revision->body_plain_text ?? ''),
            ];

            $revision->fill([
                ...$draftData,
                'edited_by' => $actor->getKey(),
            ])->save();

            $articleValues = [
                'priority' => (int) ($data['priority'] ?? 0),
                'allow_comments' => (bool) ($data['allow_comments'] ?? true),
            ];

            if ($lockedArticle->published_version_id === null) {
                $articleValues = [
                    ...$articleValues,
                    ...$this->articleContent($draftData),
                ];
            }

            $lockedArticle->fill($articleValues)->save();

            $this->auditLogger->log('article.draft_saved', $lockedArticle, $oldValues, [
                'revision_id' => $revision->getKey(),
                'title' => $revision->title,
                'slug' => $revision->slug,
                'category_id' => $revision->category_id,
                'body_plain_text_length' => mb_strlen($revision->body_plain_text ?? ''),
            ]);

            return $revision->refresh();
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
